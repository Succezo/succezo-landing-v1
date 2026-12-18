# Startup failures

A fresh SQLite startup reported 34 module failures. Do not deploy until these are resolved. Check module dependencies, route authorization and schema migrations against a copy of existing data before enabling affected features.

```text
Failed to load crm-customization.js: registerRoute is not defined
Failed to load sales-marketing.js: no such column: page_id
Failed to load pos-system.js: db is not defined
Failed to load pharma-domain.js: db is not defined
Failed to load social-media-integration.js: duplicate column name: page_id
Failed to load cloud-storage.js: app is not defined
Failed to load workflow-engine.js: app is not defined
Failed to load whatsapp-enhancements.js: db is not defined
Failed to load deployment-infrastructure.js: db is not defined
Failed to load mobile-api.js: db is not defined
Failed to load public-api.js: db is not defined
Failed to load security-hardening.js: crypto.randomBytes is not a function
Failed to load security-enhancements.js: app is not defined
Failed to load security-layer.js: db is not defined
Failed to load i18n-pwa.js: db is not defined
Failed to load advanced-search.js: db is not defined
Failed to load video-conferencing.js: db is not defined
Failed to load webhook-retry-engine.js: db is not defined
Failed to load reporting-export.js: db is not defined
Failed to load api-integrations.js: no such column: chat_id
Failed to load communication-hub.js: app is not defined
Failed to load calendar-scheduling.js: app is not defined
Failed to load meeting-integrations.js: JWT_SECRET is not defined
Failed to load ai-automation.js: Cannot find module './server.js'
Failed to load ecommerce-suite.js: db is not defined
Failed to load marketing-automation.js: db is not defined
Failed to load customer-pipeline.js: app is not defined
Failed to load performance-security-suite.js: db is not defined
Failed to load advanced-scheduler.js: db is not defined
Failed to load booking-enhancements.js: app is not defined
Failed to load analytics-dashboard.js: db is not defined
Failed to load voip-funnel-blog.js: app is not defined
Failed to load omnichannel-hub.js: app is not defined
Seed failed for inventory-warehouse.js: uuidv4 is not defined
```
