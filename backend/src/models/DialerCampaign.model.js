const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const dialerCampaignSchema = new mongoose.Schema({
  campaignCode: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: ['DRAFT', 'RUNNING', 'PAUSED', 'STOPPED', 'COMPLETED'],
    default: 'DRAFT',
    index: true,
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedAgents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  availableAgents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  queueLeadIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lead' }],
  currentIndex: { type: Number, default: 0 },

  // Guardrails & Calling Controls
  dailyCallingLimit: { type: Number, default: 120, min: 1 },
  leadAttemptLimit: { type: Number, default: 5, min: 1 },
  retryIntervalMinutes: { type: Number, default: 180, min: 5 },
  callingHoursStart: { type: String, default: '09:30' }, // HH:mm
  callingHoursEnd: { type: String, default: '19:30' },   // HH:mm
  quietHoursEnabled: { type: Boolean, default: true },
  callerIdNumber: { type: String, default: '+91 22 4001 9900' },
  language: { type: String, default: 'English / Hindi' },
  scriptText: {
    type: String,
    default:
      'Hello, this is {agentName} calling from Homevilla Realty regarding your property enquiry. Is now a good time for a quick 2-minute call?',
  },
  budgetLimitINR: { type: Number, default: 5000 },
  budgetUsedINR: { type: Number, default: 0 },
  totalDialed: { type: Number, default: 0 },
  totalConnected: { type: Number, default: 0 },
  branch: { type: String, default: 'All Branches' },
  startedAt: { type: Date, default: null },
  pausedAt: { type: Date, default: null },
  stoppedAt: { type: Date, default: null },
});

dialerCampaignSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('DialerCampaign', dialerCampaignSchema);
