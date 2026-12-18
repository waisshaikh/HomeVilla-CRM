const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const developerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, index: true },
  reraNumber: { type: String, default: '', trim: true },
  contactPerson: { type: String, default: '', trim: true },
  phone: { type: String, default: '', trim: true },
  email: { type: String, default: '', trim: true },
  headquartersCity: { type: String, default: '', trim: true },
  notes: { type: String, default: '' },
});

developerSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Developer', developerSchema);
