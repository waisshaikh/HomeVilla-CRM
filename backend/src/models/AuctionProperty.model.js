const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const auctionPropertySchema = new mongoose.Schema({
  auctionCode: { type: String, required: true, unique: true, trim: true },
  title: { type: String, required: true, trim: true },
  bankName: { type: String, required: true, trim: true },
  branchName: { type: String, default: '' },
  locality: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  propertyType: { type: String, default: 'APARTMENT' },
  reservePrice: { type: Number, required: true, min: 0 },
  emdAmount: { type: Number, required: true, min: 0 },
  inspectionDate: { type: Date, default: null },
  auctionDate: { type: Date, required: true },
  noticeNumber: { type: String, default: '' },
  reviewStatus: {
    type: String,
    enum: ['UNDER_REVIEW', 'APPROVED_FOR_BIDDING', 'ON_HOLD', 'CLOSED'],
    default: 'UNDER_REVIEW',
  },
  notes: { type: String, default: '' },
});

auctionPropertySchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('AuctionProperty', auctionPropertySchema);
