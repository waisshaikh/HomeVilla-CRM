const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  relatedLead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null },
  relatedProperty: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
  priority: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
    default: 'MEDIUM',
  },
  status: {
    type: String,
    enum: ['TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
    default: 'TODO',
    index: true,
  },
  dueDate: { type: Date, required: true, index: true },
  completedAt: { type: Date, default: null },
  reminderSent: { type: Boolean, default: false },
});

taskSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Task', taskSchema);
