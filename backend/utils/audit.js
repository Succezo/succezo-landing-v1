const { config } = require('../../config/env');

function logAction({ userId, action, entityType, entityId, changes, ipAddress }) {
  const entry = {
    user_id: userId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    changes: JSON.stringify(changes || {}),
    ip_address: ipAddress,
    user_agent: '',
    created_at: new Date().toISOString(),
  };
  return entry;
}

function formatAuditEntry(entry) {
  return {
    ...entry,
    changes: JSON.parse(entry.changes || '{}'),
    timestamp: entry.created_at,
  };
}

function filterAuditLogs(logs, { userId, action, entityType, startDate, endDate } = {}) {
  return logs.filter(log => {
    if (userId && log.user_id !== userId) return false;
    if (action && log.action !== action) return false;
    if (entityType && log.entity_type !== entityType) return false;
    if (startDate && log.created_at < startDate) return false;
    if (endDate && log.created_at > endDate) return false;
    return true;
  });
}

function diffChanges(before, after) {
  const changes = {};
  const allKeys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  allKeys.forEach(key => {
    if (before[key] !== after[key]) {
      changes[key] = { from: before[key], to: after[key] };
    }
  });
  return changes;
}

module.exports = { logAction, formatAuditEntry, filterAuditLogs, diffChanges };
