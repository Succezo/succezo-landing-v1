const { db } = require('../config/database');

function scoreContact(contactId) {
  const contact = db.get('SELECT * FROM contacts WHERE id = ?', [contactId]);
  if (!contact) return null;

  const factors = {
    emailValid: contact.email ? 25 : 0,
    phoneValid: contact.phone ? 25 : 0,
    hasCompany: contact.company ? 20 : 0,
    hasJobTitle: contact.job_title ? 15 : 0,
    isVerified: contact.is_verified ? 15 : 0,
  };

  const score = Object.values(factors).reduce((a, b) => a + b, 0);

  db.run('UPDATE contacts SET lead_score = ? WHERE id = ?', [score, contactId]);

  return { contactId, score, factors };
}

function scoreBatch(contactIds) {
  return contactIds.map(id => scoreContact(id)).filter(Boolean);
}

function scoreAll() {
  const contacts = db.all('SELECT id FROM contacts');
  return scoreBatch(contacts.map(c => c.id));
}

function getTopContacts(limit = 100) {
  return db.all('SELECT * FROM contacts ORDER BY lead_score DESC LIMIT ?', [limit]);
}

module.exports = { scoreContact, scoreBatch, scoreAll, getTopContacts };
