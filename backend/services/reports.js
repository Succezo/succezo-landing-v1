const { db } = require('../config/database');

function generateReport(reportConfig) {
  const report = {
    name: reportConfig.name,
    type: reportConfig.type,
    data: [],
    generatedAt: new Date().toISOString(),
  };

  const { from, to, metrics, filters } = reportConfig.query || {};

  if (reportConfig.type === 'page_views') {
    report.data = queryPageViews(from, to, filters);
  } else if (reportConfig.type === 'leads') {
    report.data = queryLeads(from, to, filters);
  } else if (reportConfig.type === 'conversions') {
    report.data = queryConversions(from, to, filters);
  } else {
    report.data = queryGeneric(reportConfig, from, to);
  }

  return report;
}

function queryPageViews(from, to) {
  return db.all(
    `SELECT entity_id, COUNT(*) as views FROM events WHERE event_type = 'page_view' AND timestamp >= ? AND timestamp <= ? GROUP BY entity_id`,
    [from, to]
  );
}

function queryLeads(from, to) {
  return db.all(
    `SELECT lead_source, COUNT(*) as count FROM contacts WHERE created_at >= ? AND created_at <= ? GROUP BY lead_source`,
    [from, to]
  );
}

function queryConversions(from, to) {
  return db.all(
    `SELECT p.title, p.conversions, p.views, ROUND(p.conversions * 100.0 / NULLIF(p.views, 0), 2) as rate FROM pages p WHERE p.created_at >= ? AND p.created_at <= ? AND p.views > 0`,
    [from, to]
  );
}

function queryGeneric(config, from, to) {
  return [];
}

function getReportTemplates() {
  return [
    { name: 'page_views', label: 'Page Views', metrics: ['views', 'unique_visitors'] },
    { name: 'leads', label: 'Lead Report', metrics: ['count', 'by_source'] },
    { name: 'conversions', label: 'Conversion Report', metrics: ['rate', 'by_page'] },
    { name: 'bookings', label: 'Booking Report', metrics: ['count', 'revenue'] },
    { name: 'revenue', label: 'Revenue Report', metrics: ['total', 'by_source'] },
  ];
}

module.exports = { generateReport, getReportTemplates };
