const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const unitSchema = new mongoose.Schema(
  {
    unitNumber: { type: String, required: true, trim: true },
    floor: { type: Number, default: 1 },
    configuration: { type: String, default: '2 BHK' },
    carpetAreaSqFt: { type: Number, default: 0 },
    price: { type: Number, default: 0 },
    availability: {
      type: String,
      enum: ['AVAILABLE', 'ON_HOLD', 'BOOKED', 'SOLD'],
      default: 'AVAILABLE',
    },
  },
  { _id: true }
);

const towerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    totalFloors: { type: Number, default: 10 },
    units: [unitSchema],
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema({
  projectCode: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true, index: true },
  developer: { type: mongoose.Schema.Types.ObjectId, ref: 'Developer', default: null },
  city: { type: String, required: true, trim: true },
  locality: { type: String, required: true, trim: true },
  reraNumber: { type: String, default: '', trim: true },
  possessionDate: { type: Date, default: null },
  status: {
    type: String,
    enum: ['UPCOMING', 'UNDER_CONSTRUCTION', 'READY_TO_MOVE', 'COMPLETED'],
    default: 'UNDER_CONSTRUCTION',
  },
  towers: [towerSchema],
  description: { type: String, default: '' },
});

projectSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Project', projectSchema);
