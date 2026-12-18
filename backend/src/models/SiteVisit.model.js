const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const siteVisitSchema = new mongoose.Schema({
  visitCode: { type: String, required: true, unique: true, trim: true },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true, index: true },
  assignedEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  scheduledAt: { type: Date, required: true, index: true },
  status: {
    type: String,
    enum: ['SCHEDULED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW'],
    default: 'SCHEDULED',
    index: true,
  },
  checkInAt: { type: Date, default: null },
  checkInNote: { type: String, default: '' },
  overallFeedback: { type: String, default: '' },
  nextFollowUpAt: { type: Date, default: null },
});

siteVisitSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('SiteVisit', siteVisitSchema);
