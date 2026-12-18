const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const leadSchema = new mongoose.Schema({
  leadCode: { type: String, required: true, unique: true, trim: true, index: true },
  customerName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, index: true },
  email: { type: String, default: '', lowercase: true, trim: true, index: true },
  source: {
    type: String,
    enum: ['WEBSITE', 'WHATSAPP', 'WALK_IN', 'REFERRAL', 'CHANNEL_PARTNER', 'PHONE_CALL', 'PORTAL', 'CAMPAIGN'],
    default: 'WEBSITE',
    index: true,
  },
  interestedProperty: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null, index: true },
  additionalInterestedProperties: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Property' }],
  budgetMin: { type: Number, default: 0 },
  budgetMax: { type: Number, default: 0 },
  budgetLabel: { type: String, default: '' },
  preferredLocation: { type: String, default: '', trim: true },
  configuration: { type: String, default: '', trim: true },
  assignedEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  channelPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'ChannelPartner', default: null },
  temperature: {
    type: String,
    enum: ['HOT', 'WARM', 'COLD'],
    default: 'WARM',
    index: true,
  },
  status: {
    type: String,
    enum: ['NEW', 'CONTACTED', 'QUALIFIED', 'SITE_VISIT_SCHEDULED', 'NEGOTIATION', 'BOOKED', 'LOST', 'ON_HOLD'],
    default: 'NEW',
    index: true,
  },
  nextFollowUpAt: { type: Date, default: null, index: true },
  nextAction: {
    type: String,
    enum: ['NONE', 'CALL_BACK', 'SHARE_PROPERTY', 'ARRANGE_SITE_VISIT', 'SEND_WHATSAPP', 'CLOSE_LEAD'],
    default: 'CALL_BACK',
  },
  doNotCall: { type: Boolean, default: false, index: true },
  invalidNumber: { type: Boolean, default: false, index: true },
  lastContactedAt: { type: Date, default: null },
  callAttemptsCount: { type: Number, default: 0 },
  connectedCallsCount: { type: Number, default: 0 },
  activeCallLock: {
    lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    lockedAt: { type: Date, default: null },
    callId: { type: String, default: '' },
  },
  notes: { type: String, default: '' },
  enquiryCount: { type: Number, default: 1 },
  isPotentialDuplicate: { type: Boolean, default: false },
  duplicateOfLead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null },
  lostReason: { type: String, default: '' },
  aiSummary: {
    summaryText: { type: String, default: '' },
    qualificationScore: { type: Number, default: null },
    reviewedByEmployee: { type: Boolean, default: false },
    generatedAt: { type: Date, default: null },
  },
});

leadSchema.index({ customerName: 'text', phone: 'text', email: 'text', leadCode: 'text', preferredLocation: 'text' });

leadSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Lead', leadSchema);
