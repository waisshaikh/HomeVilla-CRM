const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const roleSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, uppercase: true, trim: true },
  label: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  permissions: [{ type: String }],
  permissionsCustomized: { type: Boolean, default: false },
  isSystem: { type: Boolean, default: true },
});

roleSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Role', roleSchema);
