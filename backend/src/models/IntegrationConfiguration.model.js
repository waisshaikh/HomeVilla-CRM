const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const integrationConfigurationSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
  },
  name: { type: String, required: true },
  category: {
    type: String,
    enum: ['PUBLISHING', 'MESSAGING', 'AUTOMATION', 'AI', 'STORAGE', 'TELEPHONY'],
    required: true,
  },
  status: {
    type: String,
    enum: ['SIMULATED', 'MOCK', 'NOT_CONFIGURED', 'CONFIGURED'],
    default: 'NOT_CONFIGURED',
  },
  isEnabled: { type: Boolean, default: false },
  endpointUrl: { type: String, default: '' },
  notes: { type: String, default: '' },
  configPublic: { type: mongoose.Schema.Types.Mixed, default: {} },
  lastTestedAt: { type: Date, default: null },
});

integrationConfigurationSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('IntegrationConfiguration', integrationConfigurationSchema);
