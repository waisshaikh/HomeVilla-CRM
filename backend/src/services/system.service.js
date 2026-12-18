const systemRepo = require('../repositories/system.repository');
const { ROLES } = require('../config/permissions');

class SystemService {
  async recordAudit({ actor = null, action, entityType, entityId, summary, details = {} }) {
    return systemRepo.createAuditLog({
      actor: actor?.id || null,
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'SYSTEM',
      action,
      entityType,
      entityId: String(entityId),
      summary,
      details,
    });
  }

  async notify({
    recipient = null,
    targetRoles = [],
    type = 'SYSTEM',
    title,
    message,
    linkPath = '',
    relatedEntityType = '',
    relatedEntityId = '',
  }) {
    return systemRepo.createNotification({
      recipient,
      targetRoles,
      type,
      title,
      message,
      linkPath,
      relatedEntityType,
      relatedEntityId: relatedEntityId ? String(relatedEntityId) : '',
    });
  }

  async notifyAdmins({ type, title, message, linkPath, relatedEntityType, relatedEntityId }) {
    return this.notify({
      targetRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.DIRECTOR],
      type,
      title,
      message,
      linkPath,
      relatedEntityType,
      relatedEntityId,
    });
  }

  async getNotificationsForUser(user) {
    return systemRepo.listNotificationsForUser(user.id, user.role);
  }

  async markNotificationRead(notificationId, userId) {
    return systemRepo.markNotificationRead(notificationId, userId);
  }

  async markAllNotificationsRead(user) {
    return systemRepo.markAllNotificationsRead(user.id, user.role);
  }

  async listAuditLogs(filter = {}, limit = 60) {
    return systemRepo.listAuditLogs(filter, limit);
  }

  async listIntegrations() {
    return systemRepo.listIntegrations();
  }

  async updateIntegration(key, updates) {
    return systemRepo.upsertIntegration(key, {
      ...updates,
      lastTestedAt: new Date(),
    });
  }
}

module.exports = new SystemService();
