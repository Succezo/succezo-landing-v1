const { config } = require('../../config/env');

async function getProfile() {
  return { id: '', name: '', email: '' };
}

async function createPost({ text, visibility }) {
  return { id: 'li_post_123', text, visibility };
}

async function searchPeople({ keywords }) {
  return { elements: [] };
}

async function getCompany(companyId) {
  return { id: companyId, name: '' };
}

module.exports = { getProfile, createPost, searchPeople, getCompany };
