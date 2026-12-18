const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const callLogSchema = new mongoose.Schema({
  callCode: { type: String, required: true, unique: true, trim: true, index: true },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true, index: true },
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  campaign: { type: mongoose.Schema.Types.ObjectId, ref: 'DialerCampaign', default: null, index: true },
  branch: { type: String, default: 'Mumbai HQ - Bandra', index: true },

  direction: {
    type: String,
    enum: ['OUTBOUND', 'INBOUND'],
    default: 'OUTBOUND',
    index: true,
  },
  callMode: {
    type: String,
    enum: ['CLOUD_TELEPHONY', 'MANUAL_DEVICE', 'POWER_DIALER'],
    default: 'MANUAL_DEVICE',
  },
  status: {
    type: String,
    enum: ['CALLING', 'RINGING', 'CONNECTED', 'BUSY', 'NO_ANSWER', 'FAILED', 'COMPLETED'],
    default: 'CALLING',
    index: true,
  },
  outcome: {
    type: String,
    enum: ['PENDING', 'CONNECTED', 'NO_ANSWER', 'BUSY', 'WRONG_NUMBER', 'INTERESTED', 'NOT_INTERESTED'],
    default: 'PENDING',
    index: true,
  },

  // Strict separation: never mark PROVIDER_CONFIRMED without telephony provider webhook
  verificationStatus: {
    type: String,
    enum: ['PROVIDER_CONFIRMED', 'MANUAL_UNVERIFIED'],
    default: 'MANUAL_UNVERIFIED',
    index: true,
  },
  providerName: { type: String, default: 'NOT_CONFIGURED' },
  providerCallId: { type: String, default: '', index: true },
  virtualCallerId: { type: String, default: '+91 22 4001 9900' },

  startedAt: { type: Date, default: Date.now, index: true },
  endedAt: { type: Date, default: null },
  durationSeconds: { type: Number, default: 0, min: 0 },

  customerRequirements: { type: String, default: '' },
  summary: { type: String, default: '' },
  nextAction: {
    type: String,
    enum: ['CALL_BACK', 'SHARE_PROPERTY', 'ARRANGE_SITE_VISIT', 'SEND_WHATSAPP', 'CLOSE_LEAD'],
    default: 'CALL_BACK',
  },
  nextFollowUpAt: { type: Date, default: null },

  // Idempotency for offline mobile sync & webhook retries
  offlineClientId: { type: String, sparse: true, unique: true },
  syncedFromOffline: { type: Boolean, default: false },
  webhookEventIds: [{ type: String }],

  // Phase 3: Recording & AI Intelligence (disabled unless configured + consented)
  recordingStatus: {
    type: String,
    enum: ['DISABLED', 'PENDING_CONSENT', 'SYNCED_ENCRYPTED', 'FAILED'],
    default: 'DISABLED',
  },
  recordingSource: {
    type: String,
    enum: ['NONE', 'CLOUD_TELEPHONY', 'SAMSUNG_NATIVE_SYNC'],
    default: 'NONE',
  },
  recordingStorageKey: { type: String, default: '' },
  recordingMimeType: { type: String, default: '' },
  lawfulNoticeConfirmed: { type: Boolean, default: false },

  aiStatus: {
    type: String,
    enum: ['DISABLED', 'NOT_CONFIGURED', 'PENDING_REVIEW', 'REVIEWED'],
    default: 'NOT_CONFIGURED',
  },
  aiInsights: {
    transcript: { type: String, default: '' },
    callSummary: { type: String, default: '' },
    extractedBudget: { type: String, default: '' },
    extractedLocation: { type: String, default: '' },
    extractedPropertyPreference: { type: String, default: '' },
    objections: [{ type: String }],
    interestClassification: { type: String, default: '' },
    recommendedNextAction: { type: String, default: '' },
    qualityScore: { type: Number, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
});

callLogSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('CallLog', callLogSchema);
