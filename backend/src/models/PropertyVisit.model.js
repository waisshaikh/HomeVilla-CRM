const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const propertyVisitSchema = new mongoose.Schema({
  siteVisit: { type: mongoose.Schema.Types.ObjectId, ref: 'SiteVisit', required: true, index: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  interestLevel: {
    type: String,
    enum: ['HIGH', 'MEDIUM', 'LOW', 'NOT_INTERESTED'],
    default: 'MEDIUM',
  },
  feedback: { type: String, default: '' },
  visitedAt: { type: Date, default: null },
});

propertyVisitSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('PropertyVisit', propertyVisitSchema);
