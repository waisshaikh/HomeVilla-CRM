const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  targetRoles: [{ type: String }],
  type: {
    type: String,
    enum: [
      'PROPERTY_SUBMITTED',
      'PROPERTY_APPROVED',
      'PROPERTY_REJECTED',
      'PROPERTY_PUBLISHED',
      'WEBSITE_ENQUIRY',
      'LEAD_ASSIGNED',
      'TASK_DUE',
      'SITE_VISIT',
      'CALL_FOLLOWUP_DUE',
      'FOLLOWUP_ESCALATED',
      'POWER_DIALER',
      'SYSTEM',
    ],
    default: 'SYSTEM',
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  linkPath: { type: String, default: '' },
  relatedEntityType: { type: String, default: '' },
  relatedEntityId: { type: String, default: '' },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
});

notificationSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Notification', notificationSchema);
