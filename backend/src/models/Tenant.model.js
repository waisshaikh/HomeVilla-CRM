const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const tenantSchema = new mongoose.Schema({
  tenantCode: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, default: '', lowercase: true, trim: true },
  occupation: { type: String, default: '' },
  emergencyContact: { type: String, default: '' },
  kycVerified: { type: Boolean, default: false },
});

tenantSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Tenant', tenantSchema);
