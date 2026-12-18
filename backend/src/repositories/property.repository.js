const mongoose = require('mongoose');
const BaseRepository = require('./base.repository');
const Property = require('../models/Property.model');
const PropertyImage = require('../models/PropertyImage.model');
const WebsiteSyncLog = require('../models/WebsiteSyncLog.model');

const PROPERTY_POPULATE = [
  { path: 'owner', select: 'name phone email ownerCode listingPermissionGranted' },
  { path: 'assignedSalesperson', select: 'name email phone roleName' },
  { path: 'submittedBy', select: 'name email phone roleName' },
  { path: 'approvedBy', select: 'name email roleName' },
  { path: 'project', select: 'name projectCode city locality' },
];

class PropertyRepository extends BaseRepository {
  constructor() {
    super(Property);
  }

  async listProperties(filter = {}, queryParams = {}) {
    const result = await this.findPaginated(filter, queryParams, {
      sort: queryParams.sort === 'price_asc'
        ? { price: 1, rent: 1 }
        : queryParams.sort === 'price_desc'
          ? { price: -1, rent: -1 }
          : { createdAt: -1 },
      populate: PROPERTY_POPULATE,
    });

    const ids = result.items.map((p) => p.id);
    const images = await this.getImagesByPropertyIds(ids);

    result.items = result.items.map((item) => ({
      ...item,
      images: images.get(item.id) || [],
    }));

    return result;
  }

  async findByIdOrSlug(identifier) {
    const isObjectId = mongoose.Types.ObjectId.isValid(identifier);
    const query = isObjectId
      ? { $or: [{ _id: identifier }, { slug: identifier }] }
      : { slug: String(identifier).toLowerCase() };

    const doc = await Property.findOne(query).populate(PROPERTY_POPULATE).exec();
    if (!doc) return null;

    const json = doc.toJSON();
    const imagesMap = await this.getImagesByPropertyIds([json.id]);
    json.images = imagesMap.get(json.id) || [];
    return json;
  }

  async getImagesByPropertyIds(propertyIds = []) {
    if (!propertyIds.length) return new Map();
    const docs = await PropertyImage.find({ property: { $in: propertyIds } })
      .sort({ isCover: -1, sortOrder: 1, createdAt: 1 })
      .exec();

    const map = new Map();
    for (const doc of docs) {
      const json = doc.toJSON();
      const key = String(json.property);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(json);
    }
    return map;
  }

  async addImages(imagePayloads = []) {
    if (!imagePayloads.length) return [];
    const docs = await PropertyImage.insertMany(imagePayloads);
    return docs.map((d) => d.toJSON());
  }

  async countImages(propertyId) {
    return PropertyImage.countDocuments({ property: propertyId });
  }

  async updateProperty(id, updates) {
    const doc = await Property.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    })
      .populate(PROPERTY_POPULATE)
      .exec();
    if (!doc) return null;
    const json = doc.toJSON();
    const imagesMap = await this.getImagesByPropertyIds([json.id]);
    json.images = imagesMap.get(json.id) || [];
    return json;
  }

  async createSyncLog(payload) {
    const doc = await WebsiteSyncLog.create(payload);
    return doc.toJSON();
  }

  async listSyncLogs(propertyId = null, limit = 50) {
    const filter = propertyId ? { property: propertyId } : {};
    const docs = await WebsiteSyncLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('property', 'propertyCode title slug')
      .populate('triggeredBy', 'name roleName')
      .exec();
    return docs.map((d) => d.toJSON());
  }

  async getStatusCounts() {
    const [total, available, pendingApproval, approved, rejected, published] = await Promise.all([
      Property.countDocuments({}),
      Property.countDocuments({ availabilityStatus: 'AVAILABLE' }),
      Property.countDocuments({ approvalStatus: 'PENDING_APPROVAL' }),
      Property.countDocuments({ approvalStatus: 'APPROVED' }),
      Property.countDocuments({ approvalStatus: 'REJECTED' }),
      Property.countDocuments({ approvalStatus: 'APPROVED', publishingStatus: 'PUBLISHED' }),
    ]);

    return { total, available, pendingApproval, approved, rejected, published };
  }
}

module.exports = new PropertyRepository();
