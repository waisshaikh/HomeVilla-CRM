const mongoose = require('mongoose');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const propertySchema = new mongoose.Schema({
  propertyCode: { type: String, required: true, unique: true, trim: true, index: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  propertyType: {
    type: String,
    enum: ['APARTMENT', 'VILLA', 'PENTHOUSE', 'PLOT', 'COMMERCIAL', 'STUDIO', 'ROW_HOUSE'],
    required: true,
    index: true,
  },
  listingType: {
    type: String,
    enum: ['SALE', 'RENT'],
    required: true,
    index: true,
  },
  configuration: { type: String, default: '2 BHK', trim: true },
  bedrooms: { type: Number, default: 2, min: 0 },
  bathrooms: { type: Number, default: 2, min: 0 },
  carpetAreaSqFt: { type: Number, default: 0, min: 0 },
  builtUpAreaSqFt: { type: Number, default: 0, min: 0 },
  price: { type: Number, default: 0, min: 0 },
  rent: { type: Number, default: 0, min: 0 },
  securityDeposit: { type: Number, default: 0, min: 0 },
  address: { type: String, default: '' },
  locality: { type: String, required: true, trim: true, index: true },
  city: { type: String, required: true, trim: true, index: true },
  state: { type: String, default: 'Maharashtra', trim: true },
  pincode: { type: String, default: '', trim: true },
  amenities: [{ type: String, trim: true }],
  furnishingStatus: {
    type: String,
    enum: ['UNFURNISHED', 'SEMI_FURNISHED', 'FULLY_FURNISHED'],
    default: 'SEMI_FURNISHED',
  },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', default: null },
  ownerSnapshot: {
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    authorizationConfirmed: { type: Boolean, default: false },
  },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  assignedSalesperson: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  submittedAt: { type: Date, default: null },
  videoUrl: { type: String, default: '' },
  brochureUrl: { type: String, default: '' },
  reraNumber: { type: String, default: '', trim: true },
  reraRegistered: { type: Boolean, default: false },

  // Approval lifecycle (kept strictly separate from commercial availability)
  approvalStatus: {
    type: String,
    enum: ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'],
    default: 'DRAFT',
    index: true,
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  approvedAt: { type: Date, default: null },
  rejectionReason: { type: String, default: '' },
  editRequestNote: { type: String, default: '' },

  // Commercial availability status
  availabilityStatus: {
    type: String,
    enum: ['AVAILABLE', 'ON_HOLD', 'UNDER_NEGOTIATION', 'SOLD', 'RENTED', 'ARCHIVED'],
    default: 'AVAILABLE',
    index: true,
  },

  // Website / WordPress publishing status
  publishingStatus: {
    type: String,
    enum: ['NOT_PUBLISHED', 'QUEUED', 'PUBLISHING', 'PUBLISHED', 'FAILED', 'UNPUBLISHED'],
    default: 'NOT_PUBLISHED',
    index: true,
  },
  wordpressPropertyId: { type: String, default: '' },
  publishedUrl: { type: String, default: '' },
  lastSyncAt: { type: Date, default: null },
  lastSyncResult: { type: String, default: '' },
  publishingError: { type: String, default: '' },
  isSimulatedPublish: { type: Boolean, default: true },
});

propertySchema.index({ approvalStatus: 1, publishingStatus: 1, availabilityStatus: 1 });
propertySchema.index({ title: 'text', locality: 'text', city: 'text', propertyCode: 'text' });

propertySchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('Property', propertySchema);
