const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const rentalAgreementSchema = new mongoose.Schema({
  agreementCode: { type: String, required: true, unique: true, trim: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', default: null },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  renewalDate: { type: Date, default: null },
  monthlyRent: { type: Number, required: true, min: 0 },
  securityDeposit: { type: Number, default: 0, min: 0 },
  depositStatus: {
    type: String,
    enum: ['HELD', 'PARTIAL_REFUNDED', 'REFUNDED'],
    default: 'HELD',
  },
  lastRentPaidMonth: { type: String, default: '' },
  rentStatus: {
    type: String,
    enum: ['PAID', 'DUE', 'OVERDUE'],
    default: 'PAID',
  },
  status: {
    type: String,
    enum: ['ACTIVE', 'RENEWAL_DUE', 'EXPIRED', 'TERMINATED'],
    default: 'ACTIVE',
    index: true,
  },
});

rentalAgreementSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('RentalAgreement', rentalAgreementSchema);
