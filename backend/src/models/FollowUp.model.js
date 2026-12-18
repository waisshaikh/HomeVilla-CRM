const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const followUpSchema = new mongoose.Schema({
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true, index: true },
  callLog: { type: mongoose.Schema.Types.ObjectId, ref: 'CallLog', default: null },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  channel: {
    type: String,
    enum: ['CALL', 'WHATSAPP', 'EMAIL', 'MEETING', 'SITE_VISIT'],
    default: 'CALL',
  },
  nextAction: {
    type: String,
    enum: ['CALL_BACK', 'SHARE_PROPERTY', 'ARRANGE_SITE_VISIT', 'SEND_WHATSAPP', 'CLOSE_LEAD'],
    default: 'CALL_BACK',
  },
  scheduledAt: { type: Date, required: true, index: true },
  status: {
    type: String,
    enum: ['PENDING', 'COMPLETED', 'MISSED', 'CANCELLED'],
    default: 'PENDING',
    index: true,
  },
  priority: {
    type: String,
    enum: ['NORMAL', 'HIGH', 'ESCALATED'],
    default: 'NORMAL',
  },
  outcome: { type: String, default: '' },
  completedAt: { type: Date, default: null },
  escalatedAt: { type: Date, default: null },
  escalatedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  rescheduleHistory: [
    {
      fromDate: { type: Date, required: true },
      toDate: { type: Date, required: true },
      reason: { type: String, default: '' },
      rescheduledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      rescheduledAt: { type: Date, default: Date.now },
    },
  ],
});

followUpSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('FollowUp', followUpSchema);
