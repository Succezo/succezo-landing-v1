const ENUMS = {
  USER_ROLES: { USER: 'user', ADMIN: 'admin', MANAGER: 'manager', EDITOR: 'editor', VIEWER: 'viewer' },
  BOOKING_STATUS: { PENDING: 'pending', CONFIRMED: 'confirmed', CANCELLED: 'cancelled', COMPLETED: 'completed', NO_SHOW: 'no_show' },
  BOOKING_SOURCE: { WEB: 'web', MOBILE: 'mobile', API: 'api', IMPORT: 'import' },
  LEAD_STATUS: { NEW: 'new', CONTACTED: 'contacted', QUALIFIED: 'qualified', PROPOSAL: 'proposal', NEGOTIATION: 'negotiation', WON: 'won', LOST: 'lost' },
  DEAL_STAGE: { LEAD: 'lead', QUALIFIED: 'qualified', PROPOSAL: 'proposal', NEGOTIATION: 'negotiation', WON: 'won', LOST: 'lost' },
  TASK_STATUS: { PENDING: 'pending', IN_PROGRESS: 'in_progress', COMPLETED: 'completed', OVERDUE: 'overdue' },
  TASK_PRIORITY: { LOW: 'low', MEDIUM: 'medium', HIGH: 'high', URGENT: 'urgent' },
  PAYMENT_STATUS: { PENDING: 'pending', PROCESSING: 'processing', COMPLETED: 'completed', FAILED: 'failed', REFUNDED: 'refunded' },
  ORDER_STATUS: { PENDING: 'pending', PROCESSING: 'processing', SHIPPED: 'shipped', DELIVERED: 'delivered', CANCELLED: 'cancelled' },
  PAGE_STATUS: { DRAFT: 'draft', PUBLISHED: 'published', ARCHIVED: 'archived' },
  SOCIAL_POST_STATUS: { DRAFT: 'draft', SCHEDULED: 'scheduled', PUBLISHED: 'published', FAILED: 'failed' },
  COMMUNICATION_CHANNEL: { EMAIL: 'email', SMS: 'sms', WHATSAPP: 'whatsapp', PUSH: 'push' },
  PHARMA_SCHEDULE: { OTC: 'OTC', SCHEDULE_I: 'Schedule I', SCHEDULE_II: 'Schedule II', SCHEDULE_III: 'Schedule III', SCHEDULE_IV: 'Schedule IV', SCHEDULE_V: 'Schedule V' },
  DRUG_INTERACTION_SEVERITY: { MINOR: 'minor', MODERATE: 'moderate', MAJOR: 'major', CONTRAINDICATED: 'contraindicated' },
  AUDIT_ACTION: { CREATE: 'create', UPDATE: 'update', DELETE: 'delete', LOGIN: 'login', EXPORT: 'export' },
};

function values(enumObj) {
  return Object.values(enumObj);
}

function keys(enumObj) {
  return Object.keys(enumObj);
}

function getValue(key) {
  return ENUMS[key] || null;
}

module.exports = { ENUMS, values, keys, getValue };
