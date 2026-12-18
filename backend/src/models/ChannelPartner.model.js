const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const channelPartnerSchema = new mongoose.Schema({
  partnerCode: { type: String, required: true, unique: true, trim: true },
  firmName: { type: String, required: true, trim: true, index: true },
  contactPerson: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, default: '', lowercase: true, trim: true },
  reraNumber: { type: String, default: '', trim: true },
  city: { type: String, default: '', trim: true },
  commissionPercent: { type: Number, default: 2 },
  status: {
    type: String,
    enum: ['ACTIVE', 'PENDING_KYC', 'INACTIVE'],
    default: 'ACTIVE',
  },
  relationshipManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
});

channelPartnerSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('ChannelPartner', channelPartnerSchema);
