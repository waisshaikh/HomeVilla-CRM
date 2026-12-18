const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const bookingSchema = new mongoose.Schema({
  bookingCode: { type: String, required: true, unique: true, trim: true },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null },
  customerName: { type: String, required: true, trim: true },
  customerPhone: { type: String, required: true, trim: true },
  customerEmail: { type: String, default: '', trim: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  unitLabel: { type: String, default: '' },
  closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bookingDate: { type: Date, default: Date.now },
  dealValue: { type: Number, required: true, min: 0 },
  tokenAmount: { type: Number, default: 0, min: 0 },
  status: {
    type: String,
    enum: ['TOKEN_RECEIVED', 'AGREEMENT_PENDING', 'BOOKED', 'COMPLETED', 'CANCELLED'],
    default: 'TOKEN_RECEIVED',
    index: true,
  },
  cancellationReason: { type: String, default: '' },
  cancelledAt: { type: Date, default: null },
  notes: { type: String, default: '' },
});

bookingSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Booking', bookingSchema);
