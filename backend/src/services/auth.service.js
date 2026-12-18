const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const {
  ALL_PERMISSIONS,
  PERMISSION_GROUPS,
  ROLES,
  resolveEffectivePermissions,
} = require('../config/permissions');
const userRepository = require('../repositories/user.repository');
const systemService = require('./system.service');
const { generateCode } = require('../utils/helpers');

class AuthService {
  signToken(user) {
    return jwt.sign(
      {
        sub: user.id,
        role: user.roleName,
        email: user.email,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );
  }

  buildSafeUser(userDoc) {
    const json = typeof userDoc.toJSON === 'function' ? userDoc.toJSON() : { ...userDoc };
    delete json.passwordHash;
    const permissions = resolveEffectivePermissions(
      json.roleName,
      json.role?.permissions,
      json.customPermissions
    );
    return {
      ...json,
      role: json.roleName,
      permissions,
    };
  }

  async login({ email, password }) {
    const userDoc = await userRepository.findByEmailWithPassword(email);
    if (!userDoc) {
      throw new ApiError(401, 'Invalid email or password');
    }
    if (!userDoc.isActive) {
      throw new ApiError(403, 'Account is deactivated. Contact your administrator.');
    }

    const isValid = await userDoc.comparePassword(password);
    if (!isValid) {
      throw new ApiError(401, 'Invalid email or password');
    }

    await userRepository.updateById(userDoc._id, { lastLoginAt: new Date() });

    const detailed = await userRepository.findByIdDetailed(userDoc._id);
    const safeUser = this.buildSafeUser(detailed);
    const token = this.signToken(safeUser);

    await systemService.recordAudit({
      actor: { id: safeUser.id, name: safeUser.name, role: safeUser.role },
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: safeUser.id,
      summary: `${safeUser.name} (${safeUser.role}) signed in`,
    });

    return { token, user: safeUser };
  }

  async getCurrentUser(userId) {
    const detailed = await userRepository.findByIdDetailed(userId);
    if (!detailed) {
      throw new ApiError(404, 'User not found');
    }
    return this.buildSafeUser(detailed);
  }

  async listTeamUsers() {
    const users = await userRepository.listUsersWithEmployees();
    return users.map((u) => this.buildSafeUser(u));
  }

  async listRoles() {
    return userRepository.listRoles();
  }

  getPermissionCatalog() {
    return {
      all: ALL_PERMISSIONS,
      groups: PERMISSION_GROUPS,
    };
  }

  async updateRolePermissions(roleId, permissions = [], actor) {
    const role = await userRepository.findRoleById(roleId);
    if (!role) throw new ApiError(404, 'Role not found');
    if (role.name === ROLES.SUPER_ADMIN) {
      throw new ApiError(400, 'Super Admin permissions cannot be restricted');
    }

    const allowedSet = new Set(ALL_PERMISSIONS);
    const cleaned = [...new Set((Array.isArray(permissions) ? permissions : []).filter((p) => allowedSet.has(p)))];
    if (!cleaned.length) {
      throw new ApiError(400, 'At least one valid permission must remain enabled');
    }

    const updated = await userRepository.updateRolePermissions(roleId, cleaned);
    await systemService.recordAudit({
      actor,
      action: 'ROLE_PERMISSIONS_UPDATED',
      entityType: 'Role',
      entityId: roleId,
      summary: `${actor.name} updated permissions for role ${role.name} (${cleaned.length} granted)`,
      details: { permissions: cleaned },
    });

    return updated;
  }

  async createTeamUser(payload, actor) {
    const existing = await userRepository.findOne({ email: String(payload.email).toLowerCase().trim() });
    if (existing) {
      throw new ApiError(409, 'A user with this email already exists');
    }

    const roleName = String(payload.roleName || 'SALES_EXECUTIVE').toUpperCase();
    const role = await userRepository.findRoleByName(roleName);
    if (!role) {
      throw new ApiError(400, `Unknown role: ${roleName}`);
    }

    const passwordHash = await bcrypt.hash(payload.password || 'Homevilla@123', 10);
    const createdUser = await userRepository.create({
      name: payload.name,
      email: payload.email,
      phone: payload.phone || '',
      passwordHash,
      role: role.id,
      roleName,
      isActive: true,
    });

    await userRepository.createEmployeeProfile({
      employeeCode: generateCode('EMP'),
      user: createdUser.id,
      department: payload.department || 'Sales',
      designation: payload.designation || role.label,
      branch: payload.branch || 'Mumbai HQ',
      locationTrackingConsent: Boolean(payload.locationTrackingConsent),
    });

    await systemService.recordAudit({
      actor,
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: createdUser.id,
      summary: `Created team member ${createdUser.name} as ${roleName}`,
    });

    return this.getCurrentUser(createdUser.id);
  }

  async updateTeamUser(userId, updates, actor) {
    const allowed = {};
    if (updates.name !== undefined) allowed.name = updates.name;
    if (updates.phone !== undefined) allowed.phone = updates.phone;
    if (updates.isActive !== undefined) allowed.isActive = Boolean(updates.isActive);
    if (updates.roleName) {
      const roleName = String(updates.roleName).toUpperCase();
      const role = await userRepository.findRoleByName(roleName);
      if (!role) throw new ApiError(400, `Unknown role: ${roleName}`);
      allowed.role = role.id;
      allowed.roleName = roleName;
    }

    const updated = await userRepository.updateById(userId, allowed);
    if (!updated) throw new ApiError(404, 'User not found');

    if (updates.department || updates.designation || updates.branch) {
      await userRepository.updateEmployeeByUserId(userId, {
        ...(updates.department ? { department: updates.department } : {}),
        ...(updates.designation ? { designation: updates.designation } : {}),
        ...(updates.branch ? { branch: updates.branch } : {}),
      });
    }

    await systemService.recordAudit({
      actor,
      action: 'USER_UPDATED',
      entityType: 'User',
      entityId: userId,
      summary: `Updated user ${updated.name}`,
      details: allowed,
    });

    return this.getCurrentUser(userId);
  }
}

module.exports = new AuthService();
