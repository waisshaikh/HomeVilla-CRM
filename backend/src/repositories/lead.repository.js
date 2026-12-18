const BaseRepository = require('./base.repository');
const Lead = require('../models/Lead.model');
const LeadActivity = require('../models/LeadActivity.model');
const FollowUp = require('../models/FollowUp.model');

const LEAD_POPULATE = [
  { path: 'interestedProperty', select: 'propertyCode title slug locality city price rent listingType' },
  { path: 'assignedEmployee', select: 'name email phone roleName' },
  { path: 'channelPartner', select: 'firmName contactPerson phone' },
];

class LeadRepository extends BaseRepository {
  constructor() {
    super(Lead);
  }

  async listLeads(filter = {}, queryParams = {}) {
    return this.findPaginated(filter, queryParams, {
      sort: { createdAt: -1 },
      populate: LEAD_POPULATE,
    });
  }

  async findByIdDetailed(id) {
    const doc = await Lead.findById(id)
      .populate(LEAD_POPULATE)
      .populate('additionalInterestedProperties', 'propertyCode title slug locality city price listingType')
      .exec();
    if (!doc) return null;

    const [activities, followUps] = await Promise.all([
      this.listActivitiesForLead(id),
      this.listFollowUps({ lead: id }),
    ]);

    const json = doc.toJSON();
    json.activities = activities;
    json.followUps = followUps;
    return json;
  }

  async findDuplicateByPhoneOrEmail(phone, email) {
    const normalizedPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    const normalizedEmail = String(email || '').toLowerCase().trim();

    const orClauses = [];
    if (normalizedPhone) {
      orClauses.push({ phone: { $regex: `${normalizedPhone}$` } });
    }
    if (normalizedEmail) {
      orClauses.push({ email: normalizedEmail });
    }

    if (!orClauses.length) return null;
    const doc = await Lead.findOne({ $or: orClauses }).sort({ createdAt: -1 }).exec();
    return doc ? doc.toJSON() : null;
  }

  async createLead(payload) {
    const doc = await Lead.create(payload);
    return this.findById(doc._id, { populate: LEAD_POPULATE });
  }

  async updateLead(id, updates) {
    return this.updateById(id, updates, { populate: LEAD_POPULATE });
  }

  async createActivity(payload) {
    const doc = await LeadActivity.create(payload);
    return doc.toJSON();
  }

  async listActivitiesForLead(leadId) {
    const docs = await LeadActivity.find({ lead: leadId })
      .sort({ createdAt: -1 })
      .populate('actor', 'name roleName')
      .populate('property', 'propertyCode title slug')
      .exec();
    return docs.map((d) => d.toJSON());
  }

  async listRecentActivities(limit = 15, filter = {}) {
    const docs = await LeadActivity.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('lead', 'leadCode customerName status source')
      .populate('property', 'propertyCode title slug')
      .populate('actor', 'name roleName')
      .exec();
    return docs.map((d) => d.toJSON());
  }

  async createFollowUp(payload) {
    const doc = await FollowUp.create(payload);
    return doc.toJSON();
  }

  async listFollowUps(filter = {}) {
    const docs = await FollowUp.find(filter)
      .sort({ scheduledAt: 1 })
      .populate('lead', 'leadCode customerName phone status')
      .populate('assignedTo', 'name roleName')
      .exec();
    return docs.map((d) => d.toJSON());
  }

  async updateFollowUp(id, updates) {
    const doc = await FollowUp.findByIdAndUpdate(id, updates, { returnDocument: 'after' }).exec();
    return doc ? doc.toJSON() : null;
  }

  async getLeadSourceStats(filter = {}) {
    return Lead.aggregate([
      { $match: filter },
      { $group: { _id: '$source', count: { $sum: 1 } } },
      { $project: { source: '$_id', count: 1, _id: 0 } },
      { $sort: { count: -1 } },
    ]);
  }

  async getLeadStatusStats(filter = {}) {
    return Lead.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { status: '$_id', count: 1, _id: 0 } },
    ]);
  }
}

module.exports = new LeadRepository();
