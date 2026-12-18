const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const marketingCampaignSchema = new mongoose.Schema({
  campaignCode: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  channel: {
    type: String,
    enum: ['WEBSITE', 'META_ADS', 'GOOGLE_ADS', 'WHATSAPP', 'EMAIL', 'SMS', 'OFFLINE'],
    default: 'WEBSITE',
  },
  status: {
    type: String,
    enum: ['DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED'],
    default: 'ACTIVE',
  },
  budget: { type: Number, default: 0 },
  leadsGenerated: { type: Number, default: 0 },
  conversions: { type: Number, default: 0 },
  startDate: { type: Date, default: Date.now },
});

marketingCampaignSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('MarketingCampaign', marketingCampaignSchema);
