const { PERMISSIONS, ROLES } = require('../config/permissions');

function canUnmaskPhone(actor) {
  if (!actor) return false;
  if (actor.role === ROLES.SUPER_ADMIN) return true;
  return (actor.permissions || []).includes(PERMISSIONS.CALLS_UNMASK_PHONE);
}

function maskPhone(phone = '') {
  const str = String(phone || '').trim();
  if (!str) return '';
  const digits = str.replace(/\D/g, '');
  if (digits.length <= 4) return '••••';
  const last4 = digits.slice(-4);
  const prefix = str.startsWith('+') ? `${str.split(' ')[0]} ` : '';
  return `${prefix}••••• ${last4}`;
}

function applyLeadPhoneMasking(lead, actor) {
  if (!lead) return lead;
  const unmasked = canUnmaskPhone(actor);
  return {
    ...lead,
    phoneMasked: maskPhone(lead.phone),
    phone: unmasked ? lead.phone : maskPhone(lead.phone),
    isPhoneMasked: !unmasked,
  };
}

module.exports = {
  canUnmaskPhone,
  maskPhone,
  applyLeadPhoneMasking,
};
