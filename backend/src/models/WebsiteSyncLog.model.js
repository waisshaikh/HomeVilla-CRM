const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const websiteSyncLogSchema = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  adapterMode: {
    type: String,
    enum: ['SIMULATED', 'WORDPRESS_REST'],
    default: 'SIMULATED',
  },
  action: {
    type: String,
    enum: ['PUBLISH', 'UNPUBLISH', 'UPDATE'],
    default: 'PUBLISH',
  },
  status: {
    type: String,
    enum: ['SUCCESS', 'FAILED'],
    required: true,
  },
  externalId: { type: String, default: '' },
  publicUrl: { type: String, default: '' },
  message: { type: String, default: '' },
  errorDetails: { type: String, default: '' },
  triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
});

websiteSyncLogSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('WebsiteSyncLog', websiteSyncLogSchema);
