const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const bookingMilestoneSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  title: { type: String, required: true, trim: true },
  dueDate: { type: Date, required: true },
  amount: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['PENDING', 'PAID', 'OVERDUE', 'WAIVED'],
    default: 'PENDING',
  },
  paidAt: { type: Date, default: null },
  referenceNote: { type: String, default: '' },
});

bookingMilestoneSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('BookingMilestone', bookingMilestoneSchema);
