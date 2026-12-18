const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const baseSchemaPlugin = require('./plugins/baseSchema.plugin');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, trim: true, default: '' },
  passwordHash: { type: String, required: true, select: false },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true },
  roleName: { type: String, required: true, uppercase: true, index: true },
  customPermissions: [{ type: String }],
  avatarUrl: { type: String, default: '' },
  isActive: { type: Boolean, default: true, index: true },
  lastLoginAt: { type: Date, default: null },
});

userSchema.methods.comparePassword = async function comparePassword(plainText) {
  return bcrypt.compare(plainText, this.passwordHash);
};

userSchema.plugin(baseSchemaPlugin);

module.exports = mongoose.model('User', userSchema);
