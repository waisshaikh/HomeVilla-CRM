const BaseRepository = require('./base.repository');
const CallLog = require('../models/CallLog.model');
const DialerCampaign = require('../models/DialerCampaign.model');
const FollowUp = require('../models/FollowUp.model');
const Lead = require('../models/Lead.model');

const CALL_POPULATE = [
  { path: 'lead', select: 'leadCode customerName phone preferredLocation budgetLabel status temperature nextAction' },
  { path: 'agent', select: 'name email roleName' },
  { path: 'property', select: 'propertyCode title locality city listingType price rent' },
  { path: 'project', select: 'projectCode name city locality' },
  { path: 'campaign', select: 'campaignCode name' },
];

class CallRepository extends BaseRepository {
  constructor() {
    super(CallLog);
  }

  async listCalls(filter = {}, queryParams = {}) {
    return this.findPaginated(filter, queryParams, {
      sort: { startedAt: -1, createdAt: -1 },
      populate: CALL_POPULATE,
    });
  }

  async findCallById(id) {
    return this.findById(id, { populate: CALL_POPULATE });
  }

  async findByOfflineClientId(offlineClientId) {
    if (!offlineClientId) return null;
    return this.findOne({ offlineClientId }, { populate: CALL_POPULATE });
  }

  async findByProviderCallId(providerCallId) {
    if (!providerCallId) return null;
    return this.findOne({ providerCallId }, { populate: CALL_POPULATE });
  }

  async createCall(payload) {
    const doc = await CallLog.create(payload);
    return this.findCallById(doc._id);
  }

  async updateCall(id, updates) {
    return this.updateById(id, updates, { populate: CALL_POPULATE });
  }

  async countAgentCallsToday(agentId) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    return CallLog.countDocuments({
      agent: agentId,
      startedAt: { $gte: startOfDay },
    });
  }

  async acquireLeadCallLock(leadId, agentId, callCode) {
    const staleThreshold = new Date(Date.now() - 10 * 60 * 1000); // 10 min safety release
    const updated = await Lead.findOneAndUpdate(
      {
        _id: leadId,
        $or: [
          { 'activeCallLock.lockedBy': null },
          { 'activeCallLock.lockedAt': { $lt: staleThreshold } },
          { 'activeCallLock.lockedBy': agentId },
        ],
      },
      {
        $set: {
          activeCallLock: {
            lockedBy: agentId,
            lockedAt: new Date(),
            callId: callCode,
          },
        },
      },
      { returnDocument: 'after' }
    ).exec();
    return updated ? updated.toJSON() : null;
  }

  async releaseLeadCallLock(leadId) {
    await Lead.findByIdAndUpdate(leadId, {
      $set: {
        activeCallLock: { lockedBy: null, lockedAt: null, callId: '' },
      },
    }).exec();
  }

  // --- Follow-up queries ---
  async listFollowUpsDetailed(filter = {}) {
    const docs = await FollowUp.find(filter)
      .sort({ scheduledAt: 1 })
      .populate('lead', 'leadCode customerName phone status temperature interestedProperty preferredLocation budgetLabel nextAction')
      .populate('assignedTo', 'name email roleName')
      .populate('escalatedTo', 'name roleName')
      .populate('callLog', 'callCode outcome verificationStatus durationSeconds nextAction')
      .exec();
    return docs.map((d) => d.toJSON());
  }

  async findFollowUpById(id) {
    const doc = await FollowUp.findById(id)
      .populate('lead', 'leadCode customerName phone status assignedEmployee')
      .populate('assignedTo', 'name email roleName')
      .exec();
    return doc ? doc.toJSON() : null;
  }

  async updateFollowUpById(id, updates) {
    const doc = await FollowUp.findByIdAndUpdate(id, updates, { returnDocument: 'after' })
      .populate('lead', 'leadCode customerName phone status')
      .populate('assignedTo', 'name email roleName')
      .exec();
    return doc ? doc.toJSON() : null;
  }

  // --- Dialer Campaigns ---
  async listCampaigns() {
    const docs = await DialerCampaign.find({})
      .sort({ createdAt: -1 })
      .populate('assignedAgents', 'name email roleName')
      .populate('availableAgents', 'name email roleName')
      .populate('createdBy', 'name roleName')
      .exec();
    return docs.map((d) => d.toJSON());
  }

  async findCampaignById(id) {
    const doc = await DialerCampaign.findById(id)
      .populate('assignedAgents', 'name email roleName')
      .populate('availableAgents', 'name email roleName')
      .exec();
    return doc ? doc.toJSON() : null;
  }

  async createCampaign(payload) {
    const doc = await DialerCampaign.create(payload);
    return this.findCampaignById(doc._id);
  }

  async updateCampaign(id, updates) {
    const doc = await DialerCampaign.findByIdAndUpdate(id, updates, { returnDocument: 'after' })
      .populate('assignedAgents', 'name email roleName')
      .populate('availableAgents', 'name email roleName')
      .exec();
    return doc ? doc.toJSON() : null;
  }

  // --- Aggregations for Telecaller Performance Dashboard ---
  async getCallMetricsAggregate(match = {}) {
    return CallLog.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalAttempted: { $sum: 1 },
          providerConfirmedConnected: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$verificationStatus', 'PROVIDER_CONFIRMED'] },
                    { $in: ['$outcome', ['CONNECTED', 'INTERESTED', 'NOT_INTERESTED']] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          manualLoggedCount: {
            $sum: { $cond: [{ $eq: ['$verificationStatus', 'MANUAL_UNVERIFIED'] }, 1, 0] },
          },
          unansweredCount: {
            $sum: { $cond: [{ $eq: ['$status', 'NO_ANSWER'] }, 1, 0] },
          },
          busyCount: {
            $sum: { $cond: [{ $eq: ['$status', 'BUSY'] }, 1, 0] },
          },
          failedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'FAILED'] }, 1, 0] },
          },
          totalTalkSeconds: { $sum: '$durationSeconds' },
          recordingsSynced: {
            $sum: { $cond: [{ $eq: ['$recordingStatus', 'SYNCED_ENCRYPTED'] }, 1, 0] },
          },
          aiReviewedCount: {
            $sum: { $cond: [{ $eq: ['$aiStatus', 'REVIEWED'] }, 1, 0] },
          },
        },
      },
    ]);
  }
}

module.exports = new CallRepository();
