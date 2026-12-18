const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const maintenanceTicketSchema = new mongoose.Schema({
  ticketCode: { type: String, required: true, unique: true, trim: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  rentalAgreement: { type: mongoose.Schema.Types.ObjectId, ref: 'RentalAgreement', default: null },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category: {
    type: String,
    enum: ['PLUMBING', 'ELECTRICAL', 'PAINTING', 'APPLIANCE', 'STRUCTURAL', 'OTHER'],
    default: 'OTHER',
  },
  priority: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
    default: 'MEDIUM',
  },
  vendorName: { type: String, default: '' },
  vendorPhone: { type: String, default: '' },
  estimatedCost: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
    default: 'OPEN',
    index: true,
  },
});

maintenanceTicketSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('MaintenanceTicket', maintenanceTicketSchema);
