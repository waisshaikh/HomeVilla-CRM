const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const documentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: [
      'PROPERTY_PHOTO',
      'PROPERTY_BROCHURE',
      'AGREEMENT',
      'BOOKING_DOCUMENT',
      'OWNER_PERMISSION',
      'AUCTION_DOCUMENT',
      'OTHER',
    ],
    required: true,
    index: true,
  },
  visibility: {
    type: String,
    enum: ['PUBLIC', 'PRIVATE'],
    default: 'PRIVATE',
    index: true,
  },
  storageKey: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  sizeBytes: { type: Number, default: 0 },
  relatedProperty: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
  relatedBooking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  relatedOwner: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', default: null },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
});

documentSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Document', documentSchema);
