const path = require('path');
const fs = require('fs');
const ApiError = require('../utils/ApiError');
const { PERMISSIONS, ROLES } = require('../config/permissions');
const { generateCode } = require('../utils/helpers');
const { PRIVATE_UPLOAD_DIR, PUBLIC_UPLOAD_DIR } = require('../config/upload');
const {
  developerRepo,
  projectRepo,
  ownerRepo,
  channelPartnerRepo,
  siteVisitRepo,
  propertyVisitRepo,
  taskRepo,
  bookingRepo,
  bookingMilestoneRepo,
  tenantRepo,
  rentalAgreementRepo,
  maintenanceTicketRepo,
  documentRepo,
  attendanceRepo,
  leaveRequestRepo,
  auctionRepo,
  whatsappRepo,
  marketingRepo,
  supportTicketRepo,
} = require('../repositories/crm.repository');
const leadRepository = require('../repositories/lead.repository');
const propertyRepository = require('../repositories/property.repository');
const systemService = require('./system.service');

class OperationsService {
  // --- Site Visits ---
  async listSiteVisits(filter = {}) {
    const visits = await siteVisitRepo.findAll(filter, {
      sort: { scheduledAt: -1 },
      populate: [
        { path: 'lead', select: 'leadCode customerName phone status' },
        { path: 'assignedEmployee', select: 'name roleName' },
      ],
    });

    const enriched = await Promise.all(
      visits.map(async (v) => {
        const propertyVisits = await propertyVisitRepo.findAll(
          { siteVisit: v.id },
          { populate: { path: 'property', select: 'propertyCode title locality city price listingType' } }
        );
        return { ...v, propertyVisits };
      })
    );
    return enriched;
  }

  async createSiteVisit(payload, actor) {
    const visit = await siteVisitRepo.create({
      visitCode: generateCode('HV-VST'),
      lead: payload.leadId,
      assignedEmployee: payload.assignedEmployee || actor.id,
      scheduledAt: new Date(payload.scheduledAt),
      overallFeedback: payload.notes || '',
    });

    const propertyIds = Array.isArray(payload.propertyIds)
      ? payload.propertyIds
      : payload.propertyId
        ? [payload.propertyId]
        : [];

    for (const propertyId of propertyIds) {
      await propertyVisitRepo.create({
        siteVisit: visit.id,
        property: propertyId,
      });
    }

    await leadRepository.updateLead(payload.leadId, { status: 'SITE_VISIT_SCHEDULED' });
    await leadRepository.createActivity({
      lead: payload.leadId,
      actor: actor.id,
      activityType: 'SITE_VISIT',
      title: 'Site Visit Scheduled',
      description: `${actor.name} scheduled visit ${visit.visitCode} for ${new Date(payload.scheduledAt).toLocaleString()}`,
    });

    return this.listSiteVisits({ _id: visit.id }).then((res) => res[0]);
  }

  async updateSiteVisit(id, payload, actor) {
    const existing = await siteVisitRepo.findById(id);
    if (!existing) throw new ApiError(404, 'Site visit not found');

    const canManageAll =
      actor?.role === ROLES.SUPER_ADMIN ||
      (actor?.permissions || []).includes(PERMISSIONS.LEADS_VIEW_ALL);
    if (!canManageAll && String(existing.assignedEmployee) !== String(actor?.id)) {
      throw new ApiError(403, 'You can only update site visits assigned to you');
    }

    const updates = {};
    if (payload.status) updates.status = String(payload.status).toUpperCase();
    if (payload.status === 'CHECKED_IN') updates.checkInAt = new Date();
    if (payload.checkInNote !== undefined) updates.checkInNote = payload.checkInNote;
    if (payload.overallFeedback !== undefined) updates.overallFeedback = payload.overallFeedback;
    if (payload.nextFollowUpAt) updates.nextFollowUpAt = new Date(payload.nextFollowUpAt);

    const updated = await siteVisitRepo.updateById(id, updates);

    if (Array.isArray(payload.propertyVisitUpdates)) {
      for (const pv of payload.propertyVisitUpdates) {
        if (pv.id) {
          await propertyVisitRepo.updateById(pv.id, {
            interestLevel: pv.interestLevel,
            feedback: pv.feedback,
            visitedAt: new Date(),
          });
        }
      }
    }

    if (payload.nextFollowUpAt) {
      await leadRepository.updateLead(existing.lead, {
        nextFollowUpAt: new Date(payload.nextFollowUpAt),
      });
    }

    await systemService.recordAudit({
      actor,
      action: 'SITE_VISIT_UPDATED',
      entityType: 'SiteVisit',
      entityId: id,
      summary: `${actor.name} updated site visit ${existing.visitCode} (${updated.status})`,
    });

    return this.listSiteVisits({ _id: id }).then((res) => res[0]);
  }

  // --- Tasks ---
  async listTasks(filter = {}) {
    const tasks = await taskRepo.findAll(filter, {
      sort: { dueDate: 1 },
      populate: [
        { path: 'assignedTo', select: 'name roleName' },
        { path: 'relatedLead', select: 'leadCode customerName' },
        { path: 'relatedProperty', select: 'propertyCode title' },
      ],
    });
    const now = Date.now();
    return tasks.map((t) => ({
      ...t,
      isOverdue: t.status !== 'COMPLETED' && t.status !== 'CANCELLED' && new Date(t.dueDate).getTime() < now,
    }));
  }

  async createTask(payload, actor) {
    return taskRepo.create({
      title: payload.title,
      description: payload.description || '',
      assignedTo: payload.assignedTo || actor.id,
      createdBy: actor.id,
      relatedLead: payload.relatedLead || null,
      relatedProperty: payload.relatedProperty || null,
      priority: String(payload.priority || 'MEDIUM').toUpperCase(),
      dueDate: new Date(payload.dueDate || Date.now() + 86400000),
    });
  }

  async updateTask(id, payload, actor) {
    const existing = await taskRepo.findById(id);
    if (!existing) throw new ApiError(404, 'Task not found');

    const canManageAll =
      actor?.role === ROLES.SUPER_ADMIN ||
      (actor?.permissions || []).includes(PERMISSIONS.LEADS_VIEW_ALL);
    if (!canManageAll && String(existing.assignedTo) !== String(actor?.id)) {
      throw new ApiError(403, 'You can only update tasks assigned to you');
    }

    const updates = { ...payload };
    if (updates.status === 'COMPLETED') {
      updates.completedAt = new Date();
    }
    const updated = await taskRepo.updateById(id, updates);
    return updated;
  }

  // --- Projects & Developers ---
  async listProjects() {
    return projectRepo.findAll({}, { populate: 'developer' });
  }

  async createProject(payload) {
    return projectRepo.create({
      ...payload,
      projectCode: generateCode('HV-PRJ'),
    });
  }

  async listDevelopers() {
    return developerRepo.findAll({});
  }

  async createDeveloper(payload) {
    return developerRepo.create(payload);
  }

  // --- Owners & Channel Partners ---
  async listOwners() {
    return ownerRepo.findAll({});
  }

  async createOwner(payload) {
    return ownerRepo.create({
      ...payload,
      ownerCode: generateCode('HV-OWN'),
    });
  }

  async listChannelPartners() {
    return channelPartnerRepo.findAll({}, { populate: 'relationshipManager' });
  }

  async createChannelPartner(payload) {
    return channelPartnerRepo.create({
      ...payload,
      partnerCode: generateCode('HV-CP'),
    });
  }

  // --- Bookings & Milestones ---
  async listBookings() {
    const bookings = await bookingRepo.findAll({}, {
      populate: [
        { path: 'property', select: 'propertyCode title locality city' },
        { path: 'lead', select: 'leadCode customerName' },
        { path: 'closedBy', select: 'name roleName' },
      ],
    });
    return Promise.all(
      bookings.map(async (b) => ({
        ...b,
        milestones: await bookingMilestoneRepo.findAll({ booking: b.id }, { sort: { dueDate: 1 } }),
      }))
    );
  }

  async createBooking(payload, actor) {
    const booking = await bookingRepo.create({
      bookingCode: generateCode('HV-BKG'),
      lead: payload.leadId || null,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      customerEmail: payload.customerEmail || '',
      property: payload.propertyId,
      unitLabel: payload.unitLabel || '',
      closedBy: actor.id,
      dealValue: Number(payload.dealValue) || 0,
      tokenAmount: Number(payload.tokenAmount) || 0,
      status: String(payload.status || 'TOKEN_RECEIVED').toUpperCase(),
      notes: payload.notes || '',
    });

    if (payload.leadId) {
      await leadRepository.updateLead(payload.leadId, { status: 'BOOKED' });
    }
    if (payload.propertyId) {
      await propertyRepository.updateProperty(payload.propertyId, {
        availabilityStatus: 'UNDER_NEGOTIATION',
      });
    }

    if (Array.isArray(payload.milestones)) {
      for (const m of payload.milestones) {
        await bookingMilestoneRepo.create({
          booking: booking.id,
          title: m.title,
          dueDate: new Date(m.dueDate),
          amount: Number(m.amount) || 0,
        });
      }
    }

    await systemService.recordAudit({
      actor,
      action: 'BOOKING_CREATED',
      entityType: 'Booking',
      entityId: booking.id,
      summary: `${actor.name} created booking ${booking.bookingCode} for ${booking.customerName}`,
    });

    return booking;
  }

  async updateBooking(id, payload, actor) {
    const existing = await bookingRepo.findById(id);
    if (!existing) throw new ApiError(404, 'Booking not found');

    const updates = { ...payload };
    if (updates.status === 'CANCELLED') {
      updates.cancelledAt = new Date();
    }
    const updated = await bookingRepo.updateById(id, updates);

    await systemService.recordAudit({
      actor,
      action: 'BOOKING_UPDATED',
      entityType: 'Booking',
      entityId: id,
      summary: `${actor.name} updated booking ${existing.bookingCode} (${updated.status})`,
    });

    return updated;
  }

  // --- Rentals & Maintenance ---
  async getRentalsOverview() {
    const [agreements, tenants, tickets] = await Promise.all([
      rentalAgreementRepo.findAll({}, {
        populate: [
          { path: 'property', select: 'propertyCode title locality city' },
          { path: 'tenant', select: 'tenantCode name phone email' },
          { path: 'owner', select: 'name phone' },
        ],
      }),
      tenantRepo.findAll({}),
      maintenanceTicketRepo.findAll({}, {
        populate: { path: 'property', select: 'propertyCode title locality' },
      }),
    ]);

    return { agreements, tenants, tickets };
  }

  async createRentalAgreement(payload) {
    const tenant = payload.tenantId
      ? await tenantRepo.findById(payload.tenantId)
      : await tenantRepo.create({
          tenantCode: generateCode('HV-TEN'),
          name: payload.tenantName,
          phone: payload.tenantPhone,
          email: payload.tenantEmail || '',
        });

    return rentalAgreementRepo.create({
      agreementCode: generateCode('HV-RNT'),
      property: payload.propertyId,
      tenant: tenant.id,
      owner: payload.ownerId || null,
      startDate: new Date(payload.startDate),
      endDate: new Date(payload.endDate),
      renewalDate: payload.renewalDate ? new Date(payload.renewalDate) : new Date(payload.endDate),
      monthlyRent: Number(payload.monthlyRent) || 0,
      securityDeposit: Number(payload.securityDeposit) || 0,
    });
  }

  async createMaintenanceTicket(payload) {
    return maintenanceTicketRepo.create({
      ticketCode: generateCode('HV-MNT'),
      property: payload.propertyId,
      rentalAgreement: payload.rentalAgreementId || null,
      title: payload.title,
      description: payload.description || '',
      category: String(payload.category || 'OTHER').toUpperCase(),
      priority: String(payload.priority || 'MEDIUM').toUpperCase(),
      vendorName: payload.vendorName || '',
      vendorPhone: payload.vendorPhone || '',
      estimatedCost: Number(payload.estimatedCost) || 0,
    });
  }

  async updateMaintenanceTicket(id, payload) {
    const updated = await maintenanceTicketRepo.updateById(id, payload);
    if (!updated) throw new ApiError(404, 'Maintenance ticket not found');
    return updated;
  }

  // --- Documents (private storage protection) ---
  async listDocuments(actor = null) {
    const canViewPrivate =
      actor?.role === ROLES.SUPER_ADMIN ||
      (actor?.permissions || []).includes(PERMISSIONS.DOCUMENTS_PRIVATE);
    const filter = canViewPrivate ? {} : { visibility: 'PUBLIC' };
    return documentRepo.findAll(filter, {
      populate: [
        { path: 'relatedProperty', select: 'propertyCode title' },
        { path: 'uploadedBy', select: 'name roleName' },
      ],
    });
  }

  async createDocument(payload, file, actor) {
    if (!file) throw new ApiError(400, 'File is required');

    const visibility = String(payload.visibility || 'PRIVATE').toUpperCase();
    const doc = await documentRepo.create({
      title: payload.title || file.originalname,
      category: String(payload.category || 'OTHER').toUpperCase(),
      visibility,
      storageKey: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      relatedProperty: payload.relatedProperty || null,
      relatedBooking: payload.relatedBooking || null,
      relatedOwner: payload.relatedOwner || null,
      uploadedBy: actor.id,
    });

    await systemService.recordAudit({
      actor,
      action: 'DOCUMENT_UPLOADED',
      entityType: 'Document',
      entityId: doc.id,
      summary: `${actor.name} uploaded ${visibility} document "${doc.title}"`,
    });

    return doc;
  }

  async resolveDocumentFilePath(documentId, actor = null) {
    const doc = await documentRepo.findById(documentId);
    if (!doc) throw new ApiError(404, 'Document not found');

    if (doc.visibility === 'PRIVATE') {
      const canAccessPrivate =
        actor?.role === ROLES.SUPER_ADMIN ||
        (actor?.permissions || []).includes(PERMISSIONS.DOCUMENTS_PRIVATE);
      if (!canAccessPrivate) {
        throw new ApiError(403, 'Private document access requires privileged document permission');
      }
    }

    const dir = doc.visibility === 'PUBLIC' ? PUBLIC_UPLOAD_DIR : PRIVATE_UPLOAD_DIR;
    const filePath = path.join(dir, path.basename(doc.storageKey));
    if (!fs.existsSync(filePath)) {
      throw new ApiError(404, 'Document file missing on disk');
    }
    return { doc, filePath };
  }

  // --- Attendance & Leave ---
  async getAttendanceBoard(user) {
    const canManageTeam =
      user?.role === ROLES.SUPER_ADMIN ||
      (user?.permissions || []).includes(PERMISSIONS.ATTENDANCE_MANAGE);
    const scope = canManageTeam ? {} : { user: user.id };
    const [records, leaves] = await Promise.all([
      attendanceRepo.findAll(scope, { populate: { path: 'user', select: 'name roleName email' }, limit: 60 }),
      leaveRequestRepo.findAll(scope, { populate: { path: 'user', select: 'name roleName' }, limit: 40 }),
    ]);
    const todayKey = new Date().toISOString().slice(0, 10);
    const myToday = records.find(
      (r) => String(r.user?.id || r.user) === String(user.id) && r.dateKey === todayKey
    );
    return { records, leaves, myToday: myToday || null };
  }

  async checkIn(payload, user) {
    const dateKey = new Date().toISOString().slice(0, 10);
    const existing = await attendanceRepo.findOne({ user: user.id, dateKey });
    if (existing) {
      throw new ApiError(400, 'You have already checked in today');
    }

    return attendanceRepo.create({
      user: user.id,
      dateKey,
      checkInAt: new Date(),
      workMode: String(payload.workMode || 'FIELD').toUpperCase(),
      locationNote: payload.locationNote || '',
      locationConsentAcknowledged: Boolean(payload.locationConsentAcknowledged),
      status: 'PRESENT',
    });
  }

  async checkOut(user) {
    const dateKey = new Date().toISOString().slice(0, 10);
    const existing = await attendanceRepo.findOne({ user: user.id, dateKey });
    if (!existing) throw new ApiError(404, 'No check-in found for today');
    if (existing.checkOutAt) throw new ApiError(400, 'Already checked out today');

    return attendanceRepo.updateById(existing.id, { checkOutAt: new Date() });
  }

  async createLeaveRequest(payload, user) {
    return leaveRequestRepo.create({
      user: user.id,
      leaveType: String(payload.leaveType || 'CASUAL').toUpperCase(),
      startDate: new Date(payload.startDate),
      endDate: new Date(payload.endDate),
      reason: payload.reason,
    });
  }

  async reviewLeaveRequest(id, status, actor) {
    const updated = await leaveRequestRepo.updateById(id, {
      status: String(status).toUpperCase(),
      reviewedBy: actor.id,
    });
    if (!updated) throw new ApiError(404, 'Leave request not found');
    return updated;
  }

  // --- Auctions ---
  async listAuctions() {
    return auctionRepo.findAll({});
  }

  async createAuction(payload) {
    return auctionRepo.create({
      ...payload,
      auctionCode: generateCode('HV-AUC'),
    });
  }

  // --- WhatsApp (MOCK / NOT CONFIGURED Adapter) ---
  async listWhatsAppMessages() {
    return whatsappRepo.findAll({}, {
      populate: [
        { path: 'lead', select: 'leadCode customerName phone' },
        { path: 'sentBy', select: 'name roleName' },
      ],
    });
  }

  async sendWhatsAppMock(payload, actor) {
    const msg = await whatsappRepo.create({
      lead: payload.leadId || null,
      phone: payload.phone,
      customerName: payload.customerName || '',
      direction: 'OUTBOUND',
      templateName: payload.templateName || '',
      body: payload.body,
      deliveryStatus: 'NOT_CONFIGURED',
      isMock: true,
      sentBy: actor.id,
    });

    if (payload.leadId) {
      await leadRepository.createActivity({
        lead: payload.leadId,
        actor: actor.id,
        activityType: 'WHATSAPP_MESSAGE',
        title: 'WhatsApp Draft Logged (NOT CONFIGURED)',
        description: `Mock adapter logged outbound template/message; official WhatsApp Business API credentials are not configured.`,
      });
    }

    return msg;
  }

  // --- Marketing ---
  async listMarketingCampaigns() {
    return marketingRepo.findAll({});
  }

  async createMarketingCampaign(payload) {
    return marketingRepo.create({
      ...payload,
      campaignCode: generateCode('HV-MKT'),
    });
  }

  // --- Support Tickets ---
  async listSupportTickets() {
    return supportTicketRepo.findAll({}, {
      populate: [
        { path: 'property', select: 'propertyCode title' },
        { path: 'booking', select: 'bookingCode' },
        { path: 'assignedTo', select: 'name roleName' },
      ],
    });
  }

  async createSupportTicket(payload) {
    return supportTicketRepo.create({
      ...payload,
      ticketCode: generateCode('HV-SUP'),
    });
  }

  // --- AI & n8n Automation Stubs (reviewable, no external calls) ---
  async generateReviewableLeadSummary(leadId, actor) {
    const lead = await leadRepository.findByIdDetailed(leadId);
    if (!lead) throw new ApiError(404, 'Lead not found');

    const summaryText =
      `[AI DRAFT - PENDING EMPLOYEE REVIEW] Lead ${lead.customerName} (${lead.source}) ` +
      `interested in ${lead.configuration || 'residential unit'} at ${lead.preferredLocation || 'preferred locality'}. ` +
      `Current status: ${lead.status}. Recommended next step: confirm site visit window and share RERA brochure.`;

    const qualificationScore = lead.temperature === 'HOT' ? 86 : lead.temperature === 'WARM' ? 64 : 38;

    const updated = await leadRepository.updateLead(lead.id, {
      aiSummary: {
        summaryText,
        qualificationScore,
        reviewedByEmployee: false,
        generatedAt: new Date(),
      },
    });

    await systemService.recordAudit({
      actor,
      action: 'AI_LEAD_SUMMARY_DRAFTED',
      entityType: 'Lead',
      entityId: lead.id,
      summary: `Generated reviewable AI draft summary for ${lead.leadCode} (offline stub)`,
    });

    return updated;
  }
}

module.exports = new OperationsService();
