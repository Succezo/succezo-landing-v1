const { config } = require('../../config/env');

async function getSearchConsoleData(siteUrl, { startDate, endDate }) {
  const params = new URLSearchParams({ siteUrl, startDate, endDate });
  return { data: [], params };
}

async function submitSitemap(siteUrl, sitemapUrl) {
  return { submitted: true, siteUrl, sitemapUrl };
}

async function inspectUrl(siteUrl, inspectionUrl) {
  return { verdict: 'NEUTRAL', siteUrl, inspectionUrl };
}

module.exports = { getSearchConsoleData, submitSitemap, inspectUrl };
