const { config } = require('../../config/env');

async function createLead({ First_Name, Last_Name, Email, Phone, Company, Lead_Source }) {
  return { id: 'zoho_' + Date.now(), First_Name, Last_Name, Email };
}

async function createAccount({ Account_Name, Website, Industry }) {
  return { id: 'zoho_acc_' + Date.now(), Account_Name };
}

module.exports = { createLead, createAccount };
