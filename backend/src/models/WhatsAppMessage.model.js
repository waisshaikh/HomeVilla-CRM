const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const whatsappMessageSchema = new mongoose.Schema({
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null, index: true },
  phone: { type: String, required: true, trim: true },
  customerName: { type: String, default: '' },
  direction: {
    type: String,
    enum: ['INBOUND', 'OUTBOUND'],
    required: true,
  },
  templateName: { type: String, default: '' },
  body: { type: String, required: true },
  deliveryStatus: {
    type: String,
    enum: ['MOCK_QUEUED', 'NOT_CONFIGURED', 'FAILED', 'RECEIVED'],
    default: 'MOCK_QUEUED',
  },
  isMock: { type: Boolean, default: true },
  sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
});

whatsappMessageSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('WhatsAppMessage', whatsappMessageSchema);
