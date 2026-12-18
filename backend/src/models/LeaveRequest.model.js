const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const leaveRequestSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  leaveType: {
    type: String,
    enum: ['CASUAL', 'SICK', 'EARNED', 'UNPAID'],
    default: 'CASUAL',
  },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  reason: { type: String, required: true },
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING',
    index: true,
  },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
});

leaveRequestSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('LeaveRequest', leaveRequestSchema);
