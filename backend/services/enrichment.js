const { db } = require('../config/database');

function enrichContact(contactId) {
  const contact = db.get('SELECT * FROM contacts WHERE id = ?', [contactId]);
  if (!contact) return null;

  const enrichment = {
    emailValid: validateEmail(contact.email),
    phoneValid: validatePhone(contact.phone),
    companyDomain: extractDomain(contact.company),
    socialProfiles: [],
    jobTitleNormalized: normalizeJobTitle(contact.job_title),
    location: normalizeLocation(contact.city, contact.state, contact.country),
  };

  db.run(
    'UPDATE contacts SET custom_fields = ? WHERE id = ?',
    [JSON.stringify({ ...JSON.parse(contact.custom_fields || '{}'), enrichment }), contactId]
  );

  return enrichment;
}

function enrichBatch(contactIds) {
  return contactIds.map(id => enrichContact(id)).filter(Boolean);
}

function validateEmail(email) {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePhone(phone) {
  if (!phone) return false;
  return /^\+?[\d\s-()]{10,}$/.test(phone);
}

function extractDomain(company) {
  if (!company) return null;
  return company.toLowerCase().replace(/[^a-z0-9]/g, '') + '.com';
}

function normalizeJobTitle(title) {
  if (!title) return null;
  const map = { 'ceo': 'CEO', 'cto': 'CTO', 'cfo': 'CFO', 'developer': 'Software Developer', 'manager': 'Manager' };
  return map[title.toLowerCase()] || title;
}

function normalizeLocation(city, state, country) {
  const parts = [city, state, country].filter(Boolean);
  return parts.join(', ');
}

module.exports = { enrichContact, enrichBatch, validateEmail, validatePhone };
