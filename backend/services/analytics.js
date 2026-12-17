const { db } = require('../config/database');

function trackEvent(eventData) {
  const event = {
    event_type: eventData.type || 'page_view',
    entity_type: eventData.entityType || null,
    entity_id: eventData.entityId || null,
    user_id: eventData.userId || null,
    session_id: eventData.sessionId || null,
    ip_address: eventData.ipAddress || null,
    user_agent: eventData.userAgent || null,
    url: eventData.url || null,
    referrer: eventData.referrer || null,
    country: eventData.country || null,
    city: eventData.city || null,
    device: eventData.device || null,
    browser: eventData.browser || null,
    os: eventData.os || null,
    properties: JSON.stringify(eventData.properties || {}),
    timestamp: eventData.timestamp || new Date().toISOString(),
  };

  return db.run(
    'INSERT INTO events (event_type, entity_type, entity_id, user_id, session_id, ip_address, user_agent, url, referrer, country, city, device, browser, os, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    Object.values(event)
  );
}

function getPageViews(pageId, { startDate, endDate } = {}) {
  const query = `SELECT COUNT(*) as views FROM events WHERE event_type = 'page_view' AND entity_id = ?`;
  const params = [pageId];

  if (startDate) { params.push(startDate); }
  if (endDate) { params.push(endDate); }

  return db.get(query, params);
}

function getFunnel(steps) {
  return steps.map(step => ({ step: step.name, count: 0, conversion: 0 }));
}

function getHeatmapData(pageId) {
  return db.all('SELECT data_points FROM heatmaps WHERE page_id = ?', [pageId]);
}

module.exports = { trackEvent, getPageViews, getFunnel, getHeatmapData };
