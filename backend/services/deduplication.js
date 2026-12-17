const { db } = require('../config/database');
const { logger } = require('../utils/helpers');

const scoringWeights = {
  email: 0.4,
  phone: 0.3,
  name: 0.2,
  company: 0.1,
};

function deduplicateContacts(confidenceThreshold = 0.8) {
  const contacts = db.all('SELECT * FROM contacts WHERE id > 0');
  const groups = findDuplicateGroups(contacts);

  const results = { total: contacts.length, duplicates: 0, merged: 0, skipped: 0 };

  for (const group of groups) {
    const [primary, ...duplicates] = group;
    if (duplicates.length === 0) continue;

    const duplicate = duplicates[0];
    const confidence = calculateConfidence(primary, duplicate);

    if (confidence < confidenceThreshold) {
      results.skipped++;
      continue;
    }

    db.run('INSERT OR IGNORE INTO duplicate_groups (primary_id, duplicate_id, confidence, status) VALUES (?, ?, ?, ?)',
      [primary.id, duplicate.id, confidence, 'pending']);
    results.duplicates++;
  }

  return results;
}

function findDuplicateGroups(contacts) {
  const groups = new Map();

  for (let i = 0; i < contacts.length; i++) {
    for (let j = i + 1; j < contacts.length; j++) {
      const score = calculateConfidence(contacts[i], contacts[j]);
      if (score > 0.5) {
        const key = contacts[i].id < contacts[j].id ? contacts[i].id : contacts[j].id;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(score > 0.8 ? [contacts[i], contacts[j]] : []);
      }
    }
  }

  return Array.from(groups.values()).flat();
}

function calculateConfidence(a, b) {
  let score = 0;
  let totalWeight = 0;

  if (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase()) {
    score += scoringWeights.email;
  }
  totalWeight += scoringWeights.email;

  if (a.phone && b.phone && normalizePhone(a.phone) === normalizePhone(b.phone)) {
    score += scoringWeights.phone;
  }
  totalWeight += scoringWeights.phone;

  if (a.first_name && b.first_name && a.first_name.toLowerCase() === b.first_name.toLowerCase() &&
      a.last_name && b.last_name && a.last_name.toLowerCase() === b.last_name.toLowerCase()) {
    score += scoringWeights.name;
  }
  totalWeight += scoringWeights.name;

  if (a.company && b.company && a.company.toLowerCase() === b.company.toLowerCase()) {
    score += scoringWeights.company;
  }
  totalWeight += scoringWeights.company;

  return totalWeight > 0 ? score / totalWeight : 0;
}

function normalizePhone(phone) {
  return phone.replace(/\D/g, '');
}

function mergeContacts(primaryId, duplicateId) {
  const primary = db.get('SELECT * FROM contacts WHERE id = ?', [primaryId]);
  const duplicate = db.get('SELECT * FROM contacts WHERE id = ?', [duplicateId]);

  if (!primary || !duplicate) return { error: 'Contact not found' };

  const merged = { ...duplicate };
  for (const key of Object.keys(primary)) {
    if (!merged[key] && primary[key]) merged[key] = primary[key];
  }

  db.run(
    'UPDATE contacts SET tags = ?, custom_fields = ?, updated_at = ? WHERE id = ?',
    [JSON.stringify(merged.tags || []), JSON.stringify(merged.custom_fields || {}), new Date().toISOString(), primaryId]
  );

  db.run('UPDATE duplicate_groups SET status = ?, merged_at = ? WHERE primary_id = ? AND duplicate_id = ?',
    ['merged', new Date().toISOString(), primaryId, duplicateId]);

  return { merged: primaryId, removed: duplicateId };
}

function getPendingDuplicates() {
  return db.all('SELECT * FROM duplicate_groups WHERE status = ?', ['pending']);
}

module.exports = { deduplicateContacts, calculateConfidence, mergeContacts, getPendingDuplicates };
