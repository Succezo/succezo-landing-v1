const { db } = require('../../config/database');
const { normalize, levenshtein, jaroWinkler } = require('./normalize');

const thresholds = { strict: 0.85, fuzzy: 0.70, loose: 0.50 };

function findDuplicates(entityType = 'contacts', threshold = 'fuzzy') {
  const minScore = thresholds[threshold] || thresholds.fuzzy;
  const table = entityType === 'companies' ? 'companies' : 'contacts';
  const entities = db.all(`SELECT * FROM ${table}`);

  const candidates = [];
  for (let i = 0; i < entities.length; i++) {
    for (let j = i + 1; j < entities.length; j++) {
      const score = calculateDuplicateScore(entities[i], entities[j]);
      if (score >= minScore) {
        candidates.push({
          id_a: entities[i].id,
          id_b: entities[j].id,
          score,
          matched_fields: getMatchedFields(entities[i], entities[j]),
          confidence: score >= thresholds.strict ? 'high' : score >= thresholds.fuzzy ? 'medium' : 'low',
        });
      }
    }
  }

  for (const candidate of candidates) {
    db.run(
      'INSERT OR IGNORE INTO duplicate_groups (primary_id, duplicate_id, confidence, status) VALUES (?, ?, ?, ?)',
      [candidate.id_a, candidate.id_b, candidate.score, candidate.confidence === 'high' ? 'pending' : 'review']
    );
  }

  return candidates;
}

function calculateDuplicateScore(a, b) {
  let score = 0;
  let maxScore = 0;

  if (a.email && b.email) {
    maxScore += 30;
    if (a.email.toLowerCase() === b.email.toLowerCase()) score += 30;
    else score += 15;
  }
  if (a.phone && b.phone) {
    maxScore += 25;
    if (normalize.phone(a.phone) === normalize.phone(b.phone)) score += 25;
    else score += 10;
  }
  if (a.first_name && b.first_name) {
    maxScore += 20;
    const nameSim = jaroWinkler(a.first_name, b.first_name);
    score += nameSim * 20;
  }
  if (a.last_name && b.last_name) {
    maxScore += 15;
    const nameSim = jaroWinkler(a.last_name, b.last_name);
    score += nameSim * 15;
  }
  if (a.company && b.company) {
    maxScore += 10;
    const companySim = jaroWinkler(normalize.company(a.company), normalize.company(b.company));
    score += companySim * 10;
  }

  return maxScore > 0 ? score / maxScore : 0;
}

function getMatchedFields(a, b) {
  const fields = [];
  if (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase()) fields.push('email');
  if (a.phone && b.phone && normalize.phone(a.phone) === normalize.phone(b.phone)) fields.push('phone');
  if (a.first_name && b.first_name && a.first_name.toLowerCase() === b.first_name.toLowerCase()) fields.push('first_name');
  if (a.last_name && b.last_name && a.last_name.toLowerCase() === b.last_name.toLowerCase()) fields.push('last_name');
  return fields;
}

function mergeDuplicate(groupId) {
  const group = db.get('SELECT * FROM duplicate_groups WHERE id = ?', [groupId]);
  if (!group || group.status !== 'pending') return { error: 'Not mergeable' };

  const { mergeContacts } = require('../services/deduplication');
  const result = mergeContacts(group.primary_id, group.duplicate_id);

  db.run('UPDATE duplicate_groups SET status = ? WHERE id = ?', ['merged', groupId]);
  return result;
}

function rejectDuplicate(groupId) {
  return db.run('UPDATE duplicate_groups SET status = ? WHERE id = ?', ['rejected', groupId]);
}

module.exports = { findDuplicates, calculateDuplicateScore, mergeDuplicate, rejectDuplicate };
