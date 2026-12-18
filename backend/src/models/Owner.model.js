const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const ownerSchema = new mongoose.Schema({
  ownerCode: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true, index: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, default: '', lowercase: true, trim: true },
  ownerType: {
    type: String,
    enum: ['INDIVIDUAL', 'NRI', 'CORPORATE', 'INVESTOR'],
    default: 'INDIVIDUAL',
  },
  address: { type: String, default: '' },
  listingPermissionGranted: { type: Boolean, default: true },
  authorizationNote: { type: String, default: '' },
  notes: { type: String, default: '' },
});

ownerSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Owner', ownerSchema);
