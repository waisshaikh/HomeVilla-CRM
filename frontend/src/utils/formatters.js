export function formatINR(amount) {
  const value = Number(amount || 0);
  if (!value) return 'Price on Request';
  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  }
  return `₹${value.toLocaleString('en-IN')}`;
}

export function formatPropertyPrice(property) {
  if (!property) return '—';
  if (property.listingType === 'RENT') {
    return property.rent ? `${formatINR(property.rent)} / mo` : 'Rent on Request';
  }
  return formatINR(property.price);
}

export function formatDate(value, withTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return withTime
    ? date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
}

export function humanizeEnum(value = '') {
  return String(value)
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export const STATUS_TONE = {
  APPROVED: 'success',
  PUBLISHED: 'success',
  AVAILABLE: 'success',
  BOOKED: 'success',
  COMPLETED: 'success',
  ACTIVE: 'success',
  PAID: 'success',
  PRESENT: 'success',
  RESOLVED: 'success',
  HIGH: 'danger',
  URGENT: 'danger',
  HOT: 'danger',
  REJECTED: 'danger',
  FAILED: 'danger',
  LOST: 'danger',
  CANCELLED: 'danger',
  OVERDUE: 'danger',
  PENDING_APPROVAL: 'warning',
  PENDING: 'warning',
  QUEUED: 'warning',
  PUBLISHING: 'warning',
  UNDER_NEGOTIATION: 'warning',
  NEGOTIATION: 'warning',
  WARM: 'warning',
  SIMULATED: 'accent',
  NEW: 'accent',
  SITE_VISIT_SCHEDULED: 'accent',
  CHECKED_IN: 'accent',
  DRAFT: 'neutral',
  NOT_PUBLISHED: 'neutral',
  UNPUBLISHED: 'neutral',
  NOT_CONFIGURED: 'neutral',
  MOCK: 'warning',
  COLD: 'neutral',
  PROVIDER_CONFIRMED: 'success',
  MANUAL_UNVERIFIED: 'warning',
  CONNECTED: 'success',
  INTERESTED: 'success',
  NOT_INTERESTED: 'danger',
  NO_ANSWER: 'warning',
  BUSY: 'warning',
  WRONG_NUMBER: 'danger',
  CALLING: 'accent',
  RINGING: 'accent',
  RUNNING: 'success',
  PAUSED: 'warning',
  STOPPED: 'neutral',
  ESCALATED: 'danger',
  SYNCED_ENCRYPTED: 'success',
  DISABLED: 'neutral',
};
