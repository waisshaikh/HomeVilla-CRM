const BaseRepository = require('./base.repository');
const User = require('../models/User.model');
const Role = require('../models/Role.model');
const Employee = require('../models/Employee.model');

class UserRepository extends BaseRepository {
  constructor() {
    super(User);
  }

  async findByEmailWithPassword(email) {
    return User.findOne({ email: String(email).toLowerCase().trim() })
      .select('+passwordHash')
      .populate('role')
      .exec();
  }

  async findByIdWithRole(id) {
    const user = await User.findById(id).populate('role').exec();
    return user ? user.toJSON() : null;
  }

  async findByIdDetailed(id) {
    const user = await User.findById(id).populate('role').exec();
    if (!user) return null;
    const employee = await Employee.findOne({ user: user._id }).exec();
    const json = user.toJSON();
    json.employee = employee ? employee.toJSON() : null;
    return json;
  }

  async listUsersWithEmployees(filter = {}) {
    const users = await User.find(filter).sort({ createdAt: -1 }).populate('role').exec();
    const employees = await Employee.find({}).exec();
    const empMap = new Map(employees.map((e) => [String(e.user), e.toJSON()]));

    return users.map((u) => {
      const json = u.toJSON();
      json.employee = empMap.get(json.id) || null;
      return json;
    });
  }

  async listRoles() {
    const roles = await Role.find({}).sort({ name: 1 }).exec();
    return roles.map((r) => r.toJSON());
  }

  async findRoleByName(name) {
    const role = await Role.findOne({ name: String(name).toUpperCase() }).exec();
    return role ? role.toJSON() : null;
  }

  async findRoleById(id) {
    const role = await Role.findById(id).exec();
    return role ? role.toJSON() : null;
  }

  async updateRolePermissions(id, permissions) {
    const role = await Role.findByIdAndUpdate(
      id,
      { $set: { permissions, permissionsCustomized: true } },
      { returnDocument: 'after', runValidators: true }
    ).exec();
    return role ? role.toJSON() : null;
  }

  async upsertRole(name, data) {
    const role = await Role.findOneAndUpdate(
      { name: String(name).toUpperCase() },
      { $set: data },
      { returnDocument: 'after', upsert: true, runValidators: true }
    ).exec();
    return role.toJSON();
  }

  async createEmployeeProfile(payload) {
    const emp = await Employee.create(payload);
    return emp.toJSON();
  }

  async updateEmployeeByUserId(userId, updates) {
    const emp = await Employee.findOneAndUpdate(
      { user: userId },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).exec();
    return emp ? emp.toJSON() : null;
  }
}

module.exports = new UserRepository();
