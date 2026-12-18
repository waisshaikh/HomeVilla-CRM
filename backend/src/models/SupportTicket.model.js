const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const supportTicketSchema = new mongoose.Schema({
  ticketCode: { type: String, required: true, unique: true, trim: true },
  customerName: { type: String, required: true, trim: true },
  customerPhone: { type: String, required: true, trim: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
  subject: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category: {
    type: String,
    enum: ['HANDOVER', 'DOCUMENTATION', 'BILLING_QUERY', 'PROPERTY_ISSUE', 'GENERAL'],
    default: 'GENERAL',
  },
  status: {
    type: String,
    enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
    default: 'OPEN',
    index: true,
  },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
});

supportTicketSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
