const Notification = require('../models/Notification.model');
const AuditLog = require('../models/AuditLog.model');
const IntegrationConfiguration = require('../models/IntegrationConfiguration.model');

class SystemRepository {
  async createNotification(payload) {
    const doc = await Notification.create(payload);
    return doc.toJSON();
  }

  async listNotificationsForUser(userId, roleName, limit = 30) {
    const docs = await Notification.find({
      $or: [{ recipient: userId }, { targetRoles: roleName }],
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();

    return docs.map((d) => {
      const json = d.toJSON();
      json.isRead = (json.readBy || []).some((id) => String(id) === String(userId));
      return json;
    });
  }

  async markNotificationRead(notificationId, userId) {
    const doc = await Notification.findByIdAndUpdate(
      notificationId,
      { $addToSet: { readBy: userId } },
      { returnDocument: 'after' }
    ).exec();
    return doc ? doc.toJSON() : null;
  }

  async markAllNotificationsRead(userId, roleName) {
    await Notification.updateMany(
      { $or: [{ recipient: userId }, { targetRoles: roleName }] },
      { $addToSet: { readBy: userId } }
    ).exec();
  }

  async createAuditLog(payload) {
    const doc = await AuditLog.create(payload);
    return doc.toJSON();
  }

  async listAuditLogs(filter = {}, limit = 50) {
    const docs = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
    return docs.map((d) => d.toJSON());
  }

  async listIntegrations() {
    const docs = await IntegrationConfiguration.find({}).sort({ category: 1, name: 1 }).exec();
    return docs.map((d) => d.toJSON());
  }

  async findIntegrationByKey(key) {
    const doc = await IntegrationConfiguration.findOne({ key: String(key).toUpperCase() }).exec();
    return doc ? doc.toJSON() : null;
  }

  async upsertIntegration(key, payload) {
    const doc = await IntegrationConfiguration.findOneAndUpdate(
      { key: String(key).toUpperCase() },
      { $set: payload },
      { returnDocument: 'after', upsert: true, runValidators: true }
    ).exec();
    return doc.toJSON();
  }
}

module.exports = new SystemRepository();
