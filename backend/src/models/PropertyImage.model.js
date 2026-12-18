const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const propertyImageSchema = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  url: { type: String, required: true },
  publicId: { type: String, default: '' },
  storageProvider: {
    type: String,
    enum: ['CLOUDINARY', 'LOCAL'],
    default: 'LOCAL',
  },
  filename: { type: String, default: '' },
  caption: { type: String, default: '' },
  isCover: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
});

propertyImageSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('PropertyImage', propertyImageSchema);
