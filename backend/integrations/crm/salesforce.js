const { config } = require('../../config/env');

async function createLead({ FirstName, LastName, Email, Phone, Company }) {
  return { id: 'sf_' + Date.now(), FirstName, LastName, Email, success: true };
}

async function createOpportunity({ Name, Amount, StageName, CloseDate }) {
  return { id: 'sf_opp_' + Date.now(), Name, Amount, StageName };
}

module.exports = { createLead, createOpportunity };
