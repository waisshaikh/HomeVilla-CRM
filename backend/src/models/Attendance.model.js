const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const attendanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  dateKey: { type: String, required: true, index: true }, // YYYY-MM-DD
  checkInAt: { type: Date, default: null },
  checkOutAt: { type: Date, default: null },
  workMode: {
    type: String,
    enum: ['OFFICE', 'FIELD', 'REMOTE'],
    default: 'OFFICE',
  },
  locationNote: { type: String, default: '' },
  locationConsentAcknowledged: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ['PRESENT', 'HALF_DAY', 'ABSENT', 'ON_LEAVE'],
    default: 'PRESENT',
  },
});

attendanceSchema.index({ user: 1, dateKey: 1 }, { unique: true });
attendanceSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Attendance', attendanceSchema);
