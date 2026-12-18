const ApiError = require('../utils/ApiError');
const { MAX_PROPERTY_IMAGES } = require('../config/upload');
const { PERMISSIONS, ROLES } = require('../config/permissions');
const { slugify, generateCode } = require('../utils/helpers');
const propertyRepository = require('../repositories/property.repository');
const systemService = require('./system.service');
const wordpressAdapter = require('./wordpress.adapter');
const mediaStorageService = require('./mediaStorage.service');

class PropertyService {
  buildFilter(query = {}, { publicOnly = false } = {}) {
    const filter = {};

    if (publicOnly) {
      filter.approvalStatus = 'APPROVED';
      filter.publishingStatus = 'PUBLISHED';
      filter.availabilityStatus = { $in: ['AVAILABLE', 'UNDER_NEGOTIATION'] };
    } else {
      if (query.approvalStatus) filter.approvalStatus = String(query.approvalStatus).toUpperCase();
      if (query.publishingStatus) filter.publishingStatus = String(query.publishingStatus).toUpperCase();
      if (query.availabilityStatus) filter.availabilityStatus = String(query.availabilityStatus).toUpperCase();
      if (query.submittedBy) filter.submittedBy = query.submittedBy;
    }

    if (query.listingType) filter.listingType = String(query.listingType).toUpperCase();
    if (query.propertyType) filter.propertyType = String(query.propertyType).toUpperCase();
    if (query.city) filter.city = new RegExp(query.city.trim(), 'i');
    if (query.locality) filter.locality = new RegExp(query.locality.trim(), 'i');
    if (query.configuration) filter.configuration = new RegExp(query.configuration.trim(), 'i');

    if (query.bedrooms !== undefined && String(query.bedrooms).trim() !== '') {
      const rawBeds = String(query.bedrooms).trim();
      const parsedBeds = Number.parseInt(rawBeds, 10);
      if (!Number.isNaN(parsedBeds) && parsedBeds >= 0) {
        filter.bedrooms = rawBeds.endsWith('+') || parsedBeds >= 4 ? { $gte: parsedBeds } : parsedBeds;
      }
    } else if (query.minBedrooms !== undefined && String(query.minBedrooms).trim() !== '') {
      const minBeds = Number(query.minBedrooms);
      if (Number.isFinite(minBeds) && minBeds >= 0) {
        filter.bedrooms = { $gte: minBeds };
      }
    }

    const minPrice = query.minPrice !== undefined && query.minPrice !== '' ? Number(query.minPrice) : null;
    const maxPrice = query.maxPrice !== undefined && query.maxPrice !== '' ? Number(query.maxPrice) : null;
    const hasMin = minPrice !== null && Number.isFinite(minPrice) && minPrice >= 0;
    const hasMax = maxPrice !== null && Number.isFinite(maxPrice) && maxPrice > 0;
    const andClauses = [];

    if (hasMin || hasMax) {
      const amountCondition = {};
      if (hasMin) amountCondition.$gte = minPrice;
      if (hasMax) amountCondition.$lte = maxPrice;

      if (filter.listingType === 'RENT') {
        filter.rent = amountCondition;
      } else if (filter.listingType === 'SALE') {
        filter.price = amountCondition;
      } else {
        andClauses.push({
          $or: [
            { listingType: 'SALE', price: amountCondition },
            { listingType: 'RENT', rent: amountCondition },
          ],
        });
      }
    }

    if (query.search) {
      const regex = new RegExp(query.search.trim(), 'i');
      andClauses.push({
        $or: [
          { title: regex },
          { locality: regex },
          { city: regex },
          { propertyCode: regex },
          { configuration: regex },
        ],
      });
    }

    if (andClauses.length === 1) {
      filter.$or = andClauses[0].$or;
    } else if (andClauses.length > 1) {
      filter.$and = andClauses;
    }

    return filter;
  }

  hasAllPropertyAccess(actor) {
    if (!actor) return false;
    return (
      actor.role === ROLES.SUPER_ADMIN ||
      (actor.permissions || []).includes(PERMISSIONS.PROPERTIES_VIEW_ALL)
    );
  }

  canModifyProperty(property, actor) {
    if (!actor) return false;
    if (
      actor.role === ROLES.SUPER_ADMIN ||
      (actor.permissions || []).includes(PERMISSIONS.PROPERTIES_APPROVE) ||
      (actor.permissions || []).includes(PERMISSIONS.PROPERTIES_VIEW_ALL)
    ) {
      return true;
    }
    const subId = String(property.submittedBy?.id || property.submittedBy || '');
    const assignedId = String(property.assignedSalesperson?.id || property.assignedSalesperson || '');
    return subId === String(actor.id) || assignedId === String(actor.id);
  }

  async listCrmProperties(query = {}, actor = null) {
    const filter = this.buildFilter(query, { publicOnly: false });
    if (actor && !this.hasAllPropertyAccess(actor)) {
      const ownScope = {
        $or: [
          { submittedBy: actor.id },
          { assignedSalesperson: actor.id },
          { approvalStatus: 'APPROVED', availabilityStatus: 'AVAILABLE' },
        ],
      };
      if (filter.$and) {
        filter.$and.push(ownScope);
      } else if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, ownScope];
        delete filter.$or;
      } else {
        filter.$or = ownScope.$or;
      }
    }
    return propertyRepository.listProperties(filter, query);
  }

  async listPublicProperties(query = {}) {
    const filter = this.buildFilter(query, { publicOnly: true });
    return propertyRepository.listProperties(filter, query);
  }

  async getPropertyByIdOrSlug(identifier, { publicOnly = false, actor = null } = {}) {
    const property = await propertyRepository.findByIdOrSlug(identifier);
    if (!property) {
      throw new ApiError(404, 'Property not found');
    }
    if (
      publicOnly &&
      (property.approvalStatus !== 'APPROVED' || property.publishingStatus !== 'PUBLISHED')
    ) {
      throw new ApiError(404, 'Property is not published on the public website');
    }
    if (!publicOnly && actor && !this.hasAllPropertyAccess(actor) && property.approvalStatus !== 'APPROVED') {
      if (!this.canModifyProperty(property, actor)) {
        throw new ApiError(403, 'You do not have permission to view this property');
      }
    }
    return property;
  }

  async createProperty(payload, files = [], actor) {
    if (files.length > MAX_PROPERTY_IMAGES) {
      throw new ApiError(400, `Each property can have up to ${MAX_PROPERTY_IMAGES} images maximum`);
    }
    const propertyCode = generateCode('HV-PROP');
    const baseSlug = slugify(`${payload.title}-${payload.locality}-${propertyCode.slice(-4)}`);

    const amenities = Array.isArray(payload.amenities)
      ? payload.amenities
      : typeof payload.amenities === 'string' && payload.amenities.trim()
        ? payload.amenities.split(',').map((a) => a.trim()).filter(Boolean)
        : [];

    const submitImmediately = payload.submitForApproval === true || payload.submitForApproval === 'true';

    const property = await propertyRepository.create({
      propertyCode,
      slug: baseSlug,
      title: payload.title,
      description: payload.description || '',
      propertyType: String(payload.propertyType || 'APARTMENT').toUpperCase(),
      listingType: String(payload.listingType || 'SALE').toUpperCase(),
      configuration: payload.configuration || '2 BHK',
      bedrooms: Number(payload.bedrooms) || 0,
      bathrooms: Number(payload.bathrooms) || 0,
      carpetAreaSqFt: Number(payload.carpetAreaSqFt) || 0,
      builtUpAreaSqFt: Number(payload.builtUpAreaSqFt) || 0,
      price: Number(payload.price) || 0,
      rent: Number(payload.rent) || 0,
      securityDeposit: Number(payload.securityDeposit) || 0,
      address: payload.address || '',
      locality: payload.locality,
      city: payload.city,
      state: payload.state || 'Maharashtra',
      pincode: payload.pincode || '',
      amenities,
      furnishingStatus: String(payload.furnishingStatus || 'SEMI_FURNISHED').toUpperCase(),
      owner: payload.ownerId || null,
      ownerSnapshot: {
        name: payload.ownerName || '',
        phone: payload.ownerPhone || '',
        email: payload.ownerEmail || '',
        authorizationConfirmed:
          payload.authorizationConfirmed === true || payload.authorizationConfirmed === 'true',
      },
      project: payload.projectId || null,
      assignedSalesperson: payload.assignedSalesperson || actor.id,
      submittedBy: actor.id,
      submittedAt: submitImmediately ? new Date() : null,
      videoUrl: payload.videoUrl || '',
      brochureUrl: payload.brochureUrl || '',
      reraNumber: payload.reraNumber || '',
      reraRegistered: Boolean(payload.reraNumber),
      approvalStatus: submitImmediately ? 'PENDING_APPROVAL' : 'DRAFT',
      availabilityStatus: 'AVAILABLE',
      publishingStatus: 'NOT_PUBLISHED',
    });

    if (files.length > 0) {
      await this.attachUploadedFiles(property.id, files, actor);
    }

    await systemService.recordAudit({
      actor,
      action: submitImmediately ? 'PROPERTY_CREATED_AND_SUBMITTED' : 'PROPERTY_DRAFT_CREATED',
      entityType: 'Property',
      entityId: property.id,
      summary: `${actor.name} created property ${property.propertyCode} (${property.title})`,
    });

    if (submitImmediately) {
      await systemService.notifyAdmins({
        type: 'PROPERTY_SUBMITTED',
        title: 'New Property Pending Approval',
        message: `${actor.name} submitted "${property.title}" (${property.locality}, ${property.city}) for approval.`,
        linkPath: '/admin/property-approvals',
        relatedEntityType: 'Property',
        relatedEntityId: property.id,
      });
    }

    return propertyRepository.findByIdOrSlug(property.id);
  }

  async attachUploadedFiles(propertyId, files = [], actor) {
    const property = await propertyRepository.findByIdOrSlug(propertyId);
    if (!property) {
      throw new ApiError(404, 'Property not found');
    }
    if (actor && !this.canModifyProperty(property, actor)) {
      throw new ApiError(403, 'You can only upload images to properties assigned to or submitted by you');
    }

    const existingCount = await propertyRepository.countImages(propertyId);
    if (existingCount + files.length > MAX_PROPERTY_IMAGES) {
      throw new ApiError(
        400,
        `Each property can have up to ${MAX_PROPERTY_IMAGES} images maximum (currently ${existingCount}/${MAX_PROPERTY_IMAGES})`
      );
    }

    const uploadedResults = await Promise.all(
      files.map((file) => mediaStorageService.uploadPropertyImage(file, property.propertyCode))
    );

    const payloads = files.map((file, index) => ({
      property: propertyId,
      url: uploadedResults[index].url,
      publicId: uploadedResults[index].publicId,
      storageProvider: uploadedResults[index].storageProvider,
      filename: file.originalname,
      isCover: existingCount === 0 && index === 0,
      sortOrder: existingCount + index,
      uploadedBy: actor?.id || null,
    }));

    return propertyRepository.addImages(payloads);
  }

  async updateProperty(id, payload, actor) {
    const existing = await propertyRepository.findByIdOrSlug(id);
    if (!existing) throw new ApiError(404, 'Property not found');
    if (!this.canModifyProperty(existing, actor)) {
      throw new ApiError(403, 'You can only update properties assigned to or submitted by you');
    }

    const updates = { ...payload };
    delete updates.approvalStatus;
    delete updates.publishingStatus;
    delete updates.propertyCode;
    delete updates.slug;

    if (typeof updates.amenities === 'string') {
      updates.amenities = updates.amenities
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }

    const updated = await propertyRepository.updateProperty(existing.id, updates);

    await systemService.recordAudit({
      actor,
      action: 'PROPERTY_UPDATED',
      entityType: 'Property',
      entityId: existing.id,
      summary: `${actor.name} updated property ${existing.propertyCode}`,
    });

    return updated;
  }

  async submitForApproval(id, actor) {
    const property = await propertyRepository.findByIdOrSlug(id);
    if (!property) throw new ApiError(404, 'Property not found');
    if (!this.canModifyProperty(property, actor)) {
      throw new ApiError(403, 'You can only submit properties created by or assigned to you');
    }

    if (property.approvalStatus === 'APPROVED') {
      throw new ApiError(400, 'Property is already approved');
    }

    const updated = await propertyRepository.updateProperty(property.id, {
      approvalStatus: 'PENDING_APPROVAL',
      submittedAt: new Date(),
      rejectionReason: '',
    });

    await systemService.recordAudit({
      actor,
      action: 'PROPERTY_SUBMITTED',
      entityType: 'Property',
      entityId: property.id,
      summary: `${actor.name} submitted ${property.propertyCode} for admin approval`,
    });

    await systemService.notifyAdmins({
      type: 'PROPERTY_SUBMITTED',
      title: 'Property Submitted for Review',
      message: `${actor.name} submitted "${property.title}" for approval.`,
      linkPath: '/admin/property-approvals',
      relatedEntityType: 'Property',
      relatedEntityId: property.id,
    });

    return updated;
  }

  async approveProperty(id, actor, note = '') {
    const property = await propertyRepository.findByIdOrSlug(id);
    if (!property) throw new ApiError(404, 'Property not found');

    const updated = await propertyRepository.updateProperty(property.id, {
      approvalStatus: 'APPROVED',
      approvedBy: actor.id,
      approvedAt: new Date(),
      rejectionReason: '',
      editRequestNote: note || '',
    });

    await systemService.recordAudit({
      actor,
      action: 'PROPERTY_APPROVED',
      entityType: 'Property',
      entityId: property.id,
      summary: `${actor.name} approved property ${property.propertyCode} (${property.title})`,
      details: { note },
    });

    if (property.submittedBy?.id) {
      await systemService.notify({
        recipient: property.submittedBy.id,
        type: 'PROPERTY_APPROVED',
        title: 'Property Approved',
        message: `Your property "${property.title}" has been approved and is eligible for website publishing.`,
        linkPath: '/field/properties',
        relatedEntityType: 'Property',
        relatedEntityId: property.id,
      });
    }

    return updated;
  }

  async rejectProperty(id, reason, actor, { isEditRequest = false } = {}) {
    const property = await propertyRepository.findByIdOrSlug(id);
    if (!property) throw new ApiError(404, 'Property not found');

    if (!reason || !String(reason).trim()) {
      throw new ApiError(400, 'A reason is required when rejecting or requesting edits');
    }

    const updated = await propertyRepository.updateProperty(property.id, {
      approvalStatus: 'REJECTED',
      publishingStatus: property.publishingStatus === 'PUBLISHED' ? 'UNPUBLISHED' : property.publishingStatus,
      rejectionReason: isEditRequest ? '' : reason.trim(),
      editRequestNote: isEditRequest ? reason.trim() : '',
    });

    await systemService.recordAudit({
      actor,
      action: isEditRequest ? 'PROPERTY_EDIT_REQUESTED' : 'PROPERTY_REJECTED',
      entityType: 'Property',
      entityId: property.id,
      summary: `${actor.name} ${isEditRequest ? 'requested edits on' : 'rejected'} ${property.propertyCode}: ${reason}`,
      details: { reason },
    });

    if (property.submittedBy?.id) {
      await systemService.notify({
        recipient: property.submittedBy.id,
        type: 'PROPERTY_REJECTED',
        title: isEditRequest ? 'Property Edit Requested' : 'Property Rejected',
        message: `"${property.title}": ${reason.trim()}`,
        linkPath: '/field/properties',
        relatedEntityType: 'Property',
        relatedEntityId: property.id,
      });
    }

    return updated;
  }

  async publishToWebsite(id, actor) {
    const property = await propertyRepository.findByIdOrSlug(id);
    if (!property) throw new ApiError(404, 'Property not found');

    if (property.approvalStatus !== 'APPROVED') {
      throw new ApiError(400, 'Only APPROVED properties can be published to the website');
    }

    const result = await wordpressAdapter.publishProperty(property);

    const updated = await propertyRepository.updateProperty(property.id, {
      publishingStatus: result.success ? 'PUBLISHED' : 'FAILED',
      wordpressPropertyId: result.externalId || property.wordpressPropertyId,
      publishedUrl: result.publicUrl || '',
      lastSyncAt: new Date(),
      lastSyncResult: result.message,
      publishingError: result.errorDetails || '',
      isSimulatedPublish: result.isSimulated,
    });

    await propertyRepository.createSyncLog({
      property: property.id,
      adapterMode: result.adapterMode,
      action: 'PUBLISH',
      status: result.success ? 'SUCCESS' : 'FAILED',
      externalId: result.externalId,
      publicUrl: result.publicUrl,
      message: result.message,
      errorDetails: result.errorDetails,
      triggeredBy: actor.id,
    });

    await systemService.recordAudit({
      actor,
      action: result.success ? 'PROPERTY_PUBLISHED' : 'PROPERTY_PUBLISH_FAILED',
      entityType: 'Property',
      entityId: property.id,
      summary: `${actor.name} triggered Publish to Website for ${property.propertyCode} (${result.adapterMode})`,
      details: result,
    });

    if (result.success && property.submittedBy?.id) {
      await systemService.notify({
        recipient: property.submittedBy.id,
        type: 'PROPERTY_PUBLISHED',
        title: 'Property Live on Website (Simulated)',
        message: `"${property.title}" is now published on the public property portal.`,
        linkPath: `/properties/${property.slug}`,
        relatedEntityType: 'Property',
        relatedEntityId: property.id,
      });
    }

    return { property: updated, syncResult: result };
  }

  async unpublishFromWebsite(id, actor) {
    const property = await propertyRepository.findByIdOrSlug(id);
    if (!property) throw new ApiError(404, 'Property not found');

    const result = await wordpressAdapter.unpublishProperty(property);
    const updated = await propertyRepository.updateProperty(property.id, {
      publishingStatus: 'UNPUBLISHED',
      lastSyncAt: new Date(),
      lastSyncResult: result.message,
    });

    await propertyRepository.createSyncLog({
      property: property.id,
      adapterMode: result.adapterMode,
      action: 'UNPUBLISH',
      status: 'SUCCESS',
      externalId: result.externalId,
      message: result.message,
      triggeredBy: actor.id,
    });

    await systemService.recordAudit({
      actor,
      action: 'PROPERTY_UNPUBLISHED',
      entityType: 'Property',
      entityId: property.id,
      summary: `${actor.name} unpublished ${property.propertyCode}`,
    });

    return updated;
  }

  async listSyncLogs(propertyId = null) {
    return propertyRepository.listSyncLogs(propertyId);
  }
}

module.exports = new PropertyService();
