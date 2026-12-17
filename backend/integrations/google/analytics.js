const { config } = require('../../config/env');

async function getAnalyticsData(propertyId, { startDate, endDate, metrics }) {
  return { rows: [], totals: {}, propertyId };
}

async function getRealtimeData(propertyId) {
  return { activeUsers: 0 };
}

async function getAudienceData(propertyId, { startDate, endDate }) {
  return { users: 0, sessions: 0, bounceRate: 0, avgSessionDuration: 0 };
}

module.exports = { getAnalyticsData, getRealtimeData, getAudienceData };
