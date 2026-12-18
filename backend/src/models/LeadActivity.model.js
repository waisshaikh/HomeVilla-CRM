const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const leadActivitySchema = new mongoose.Schema({
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true, index: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  activityType: {
    type: String,
    enum: [
      'LEAD_CREATED',
      'WEBSITE_ENQUIRY',
      'STATUS_CHANGED',
      'ASSIGNED',
      'NOTE_ADDED',
      'CALL_LOGGED',
      'FOLLOWUP_SCHEDULED',
      'SITE_VISIT',
      'WHATSAPP_MESSAGE',
      'DUPLICATE_MERGED',
    ],
    required: true,
  },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
});

leadActivitySchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('LeadActivity', leadActivitySchema);
