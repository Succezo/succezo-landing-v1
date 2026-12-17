const { config } = require('../../config/env');

async function createContact({ email, firstname, lastname, phone, company }) {
  return { id: 'hs_' + Date.now(), email, properties: {} };
}

async function createDeal({ name, amount, stage, contactId }) {
  return { id: 'hs_deal_' + Date.now(), name, amount, dealstage: stage };
}

async function getContacts() {
  return { results: [] };
}

module.exports = { createContact, createDeal, getContacts };
