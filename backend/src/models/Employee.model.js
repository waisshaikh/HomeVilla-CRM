const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const employeeSchema = new mongoose.Schema({
  employeeCode: { type: String, required: true, unique: true, trim: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  department: { type: String, default: 'Sales', trim: true },
  designation: { type: String, default: 'Executive', trim: true },
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
  branch: { type: String, default: 'Mumbai HQ', trim: true },
  joiningDate: { type: Date, default: Date.now },
  monthlyTargetBookings: { type: Number, default: 4 },
  locationTrackingConsent: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ['ACTIVE', 'ON_LEAVE', 'INACTIVE'],
    default: 'ACTIVE',
    index: true,
  },
});

employeeSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Employee', employeeSchema);
