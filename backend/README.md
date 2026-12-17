# BookMe Landing Platform — Backend

## Folder Structure

```
backend/
  config/              - Configuration (DB, Redis, OAuth, Email, Storage)
  models/              - Database schema definitions (SQL CREATE TABLE)
    core/              - auth, users, pages, forms, bookings, communications
    crm/               - contacts, deals, tasks, companies, custom_fields
    social/            - platforms, accounts, posts, campaigns, analytics
    ecommerce/         - products, orders, payments, shipping, tax, coupons
    seo/               - meta_tags, keywords, sitemaps, backlinks, audits
    industry/          - industry_templates, industry_inventory, industry_pos, etc.
    pharma/            - drugs, prescriptions, batches, interactions
    analytics/         - events, reports, pipelines, heatmaps, kpis
  routes/              - Express route handlers organized by domain
    core/              - auth.js, pages.js, forms.js, bookings.js, uploads.js
    crm/               - contacts.js, deals.js, tasks.js, companies.js, pipelines.js
    social/            - platforms.js, accounts.js, posts.js, campaigns.js, analytics.js, listening.js
    ecommerce/         - products.js, orders.js, cart.js, payments.js, shipping.js
    seo/               - meta.js, keywords.js, sitemaps.js, backlinks.js, console.js
    industry/          - templates.js, inventory.js, pos.js, booking-types.js
    pharma/            - drugs.js, prescriptions.js, batches.js, interactions.js
    integrations/      - webhooks.js, oauth.js, third-party.js
  services/            - Business logic (scheduling, automation, AI, analytics)
    email.js, whatsapp.js, sms.js, push.js
    scheduler.js, automation.js, workflow.js
    ai.js, analytics.js, reports.js
    deduplication.js, enrichment.js, scoring.js
    notification.js, broadcast.js
  integrations/        - Third-party API integrations
    google/            - gsc.js, analytics.js, maps.js, calendar.js, drive.js
    meta/              - facebook.js, instagram.js, whatsapp-business.js
    linkedin/          - linkedin.js
    youtube/           - youtube.js
    twitter/           - twitter.js
    tiktok/            - tiktok.js
    pinterest/         - pinterest.js
    payment/           - razorpay.js, stripe.js, payu.js, cashfree.js, paypal.js
    communication/     - twilio.js, sendgrid.js, mailgun.js, postmark.js
    calendar/          - google-calendar.js, outlook.js, calcom.js
    meeting/           - zoom.js, teams.js, meet.js
    storage/           - s3.js, cloudinary.js, local.js
    crm/               - hubspot.js, zoho.js, salesforce.js
    ecommerce/         - shiprocket.js, delhivery.js, quickcommerce.js
  utils/               - Shared utilities (auth, dedup, formatting, validators)
    db.js, auth.js, audit.js, uuid.js, validators.js
    formatters.js, parsers.js, helpers.js
    dedup.js, merge.js, normalize.js
    constants.js, enums.js, schemas.js
  middlewares/          - Express middlewares
    auth.js, rateLimit.js, cors.js, csrf.js, validate.js
  migrations/          - Database migration files (001-010)
```

## Quick Start

```bash
npm install
npm run migrate   # Run all migrations
npm run dev       # Start dev server
```

## Adding a New Feature

1. Add model in `models/[domain]/model-name.js`
2. Add routes in `routes/[domain]/model-name.js`
3. Add service logic in `services/model-name.js`
4. Register routes in `routes/index.js` (auto-detected)

## Migration Runner

```bash
node migrations/index.js
```

## Architecture

- `config/` — Centralized config loaded from env vars
- `models/` — SQL CREATE TABLE statements, organized by domain
- `routes/` — Express routers, auto-registered via `routes/index.js`
- `services/` — Business logic, reusable across routes
- `integrations/` — Third-party API wrappers
- `utils/` — Shared helpers (auth, dedup, validation)
- `middlewares/` — Express middleware (auth, CORS, rate limiting)
- `migrations/` — Ordered SQL migrations tracked in `_migrations` table

## Environment Variables

See `config/env.js` for the full list of supported env vars.
Key ones: `DATABASE_URL`, `JWT_SECRET`, `PORT`, `NODE_ENV`
