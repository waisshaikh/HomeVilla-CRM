import api from '../services/api';

const QUEUE_KEY = 'homevilla-offline-call-queue';

export function getOfflineCallQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineCall(payload) {
  const queue = getOfflineCallQueue();
  const entry = {
    ...payload,
    offlineClientId:
      payload.offlineClientId || `OFFLINE-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    queuedAt: new Date().toISOString(),
  };
  queue.push(entry);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  return entry;
}

export async function syncOfflineCallQueue() {
  const queue = getOfflineCallQueue();
  if (!queue.length) return { synced: 0, remaining: 0 };

  const { data } = await api.post('/calls/offline-sync', { entries: queue });
  const results = data.data || [];
  const failedIds = new Set(results.filter((r) => !r.success).map((r) => r.offlineClientId));
  const remaining = queue.filter((item) => failedIds.has(item.offlineClientId));
  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));

  return {
    synced: queue.length - remaining.length,
    remaining: remaining.length,
  };
}
