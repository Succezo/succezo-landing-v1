# BookMe Landing Platform — Complete Documentation

> The all-in-one landing page platform with booking, WhatsApp chat, CRM, e-commerce, marketing automation, and more.
>
> **Version:** v2.0
> **Stack:** Node.js + Express + SQLite + React + Tailwind CSS
> **Deployment:** VPS, Cloud, Shared Hosting, Docker

---

## Table of Contents

- [Features](#features)
- [Quick Start](#quick-start)
- [Architecture](#architecture)
- [Module Map](#module-map)
- [API Reference](#api-reference)
- [Frontend Routes](#frontend-routes)
- [Deployment](#deployment)
- [Configuration](#configuration)
- [Developer Guide](#developer-guide)
- [Troubleshooting](#troubleshooting)

---

## Features

### Core Platform
| Feature | Description |
|---------|-------------|
| Landing Page Builder | Drag-and-drop builder with 10+ section types, 5 templates |
| Booking System | Calendar scheduling, staff management, availability, customer portal |
| WhatsApp Integration | Cloud API, templates, flows, contacts, QR codes |
| Chat Widget | Live chat, bot flows, canned responses, chat tags |
| Form Builder | Multi-step forms, 15+ field types, conditional logic |
| CRM | Contact management, lead scoring, pipeline, activities, 360° view |
| Analytics | Page views, conversions, revenue tracking, custom events |
| Team Management | Invitations, roles (admin/manager/agent/viewer) |
| E-Commerce | Products, orders, cart, payments, invoices, GST |
| Blog CMS | Posts, categories, tags, rich text editor |
| SEO Suite | Meta tags, keywords, schema.org, Search Console |
| Social Media | 8-platform posting, scheduling, analytics |
| Omnichannel | Email, SMS, WhatsApp, Push, Voice unified inbox |
| Marketing Automation | Email campaigns, drip sequences, newsletters |
| A/B Testing | Split testing for pages and forms |
| Surveys & Feedback | Custom surveys, NPS, response analytics |
| Notifications | In-app, email, push (Web Push API), SMS |
| Workflows | Visual workflow builder, triggers, conditions |
| Webhooks | Custom webhooks with retry logic, signature verification |
| Integrations | Slack, Zapier, QuickBooks, Google Calendar, Teams, SendGrid, Twilio, Trello, Asana, Stripe, Firebase |
| Maintenance Mode | Toggle site offline with custom message |
| Backup & Restore | Automated daily backups, 7-day retention, SHA-256 verification |
| Stripe Portal | Self-service subscription management |
| Push Notifications | Web Push (W3C) with subscribe/unsubscribe/broadcast |
| Dark Mode | System-wide dark mode toggle |
| Customer Portal | Self-service booking management (view/cancel/reschedule) |

### Enterprise Features
| Feature | Description |
|---------|-------------|
| Admin Roles | Role-based access control |
| Audit Logs | Complete action tracking |
| Rate Limiting | Per-user rate limits |
| Correlation IDs | Request tracing across services |
| Structured Logging | Pino-based structured logs |
| Security Hardening | Input validation, SQL injection prevention, CORS |
| Multi-Industry | 40 industry templates (healthcare, pharma, e-commerce, etc.) |
| Inventory & POS | Warehouse management, stock tracking, POS system |
| Pharma Domain | Drug management, prescriptions, drug interactions |
| VoIP & Funnels | Call tracking, marketing funnels |
| SMS & Voice | Twilio integration for SMS and voice calls |
| Video Conferencing | Meeting integration with recording support |
| Advanced Scheduler | Recurring bookings, resource management |
| Compliance Suite | GDPR, HIPAA-ready audit trails |
| i18n & PWA | Multi-language, Progressive Web App |
| Mobile API | REST API for mobile applications |
| Export/Import | CSV export/import for contacts, bookings, full database |

---

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- SQLite (auto-created, no separate install needed)

### Installation

```bash
# 1. Clone repository
git clone <your-repo-url> && cd bookme-landing

# 2. Install backend dependencies
cd backend && npm install

# 3. Install frontend dependencies
cd ../frontend && npm install

# 4. Configure backend
cd ../backend
cp .env.example .env
# Edit .env with your settings

# 5. Start development servers
# Terminal 1 - Backend (port 3001):
cd backend && npm start

# Terminal 2 - Frontend (port 3000):
cd frontend && npm run dev

# 6. Open browser
# http://localhost:3000
```

### First Login

On first run, the system creates a default admin:

```
Email:    admin@bookme.local
Password: (shown in terminal on first start)
```

**Change this immediately after first login!**

---

## Architecture

### System Overview

```
┌─────────────┐     HTTPS      ┌──────────────────┐     SQLite     ┌──────────┐
│   Browser   │ ──────────────>│   Express Server │ <────────────> │ bookme.db│
│ (React SPA) │               │   (Node.js)      │                │          │
└─────────────┘               └──────────────────┘                └──────────┘
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Express.js 4.18 |
| Database | SQLite (better-sqlite3) |
| Authentication | JWT (HS256) + bcrypt |
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS |
| Real-time | WebSocket (ws) |
| Scheduling | node-cron |
| Email | Nodemailer |
| Push | web-push (W3C) |
| Payments | Stripe |
| WhatsApp | Meta Cloud API |
| Logging | Pino |
| File Upload | Multer + Sharp |

### Patch-Based Architecture

The backend uses a **patch system** — each feature is an independent module:

```
backend/patches/
├── public-endpoints.js      ← No-auth routes
├── team-invitations.js      ← Team management
├── campaigns.js             ← Email campaigns
├── integrations-api.js      ← Third-party integrations
├── ... (50+ more patches)
```

Each patch follows this pattern:
1. **schema** — SQL CREATE TABLE statements
2. **seed** — Default data
3. **init** — Route registration

No other changes needed — patches auto-load on startup.

---

## Module Map

### Landing Page & Booking

| Module | Backend | Frontend | Routes | Description |
|--------|---------|----------|--------|-------------|
| Landing Page Engine | `landing-page-engine.js` | `App.jsx` + section components | 20+ | Page builder, sections, themes |
| Booking System | `public-endpoints.js` | `components-public-booking.jsx` | 15 | Scheduling, availability, bookings |
| Calendar Scheduling | `calendar-scheduling.js` | `components-calendar.jsx` | 12 | Calendar view, recurring events |
| Staff Management | `staff-management.js` | `components-staff-management.jsx` | 18 | Staff, schedules, time-off |
| Service Management | `App.jsx` inline | `components-services.jsx` | 8 | Services, pricing, duration |

### Chat & Communication

| Module | Backend | Frontend | Routes | Description |
|--------|---------|----------|--------|-------------|
| Chat Widget | `App.jsx` inline | `components-chat-widget.jsx` | 10 | Live chat, sessions, messages |
| WhatsApp | `whatsapp-enhancements.js` | `components-whatsapp.jsx` | 25 | Cloud API, templates, flows, QR |
| Communication Hub | `communication-hub.js` | — | 30+ | Email, SMS, Push unified |
| Omnichannel | `omnichannel-communication.js` | `components-omnichannel.jsx` | 79 | All channels, unified inbox |
| Notifications | `notification-engine.js` | `components-notifications.jsx` | 15 | In-app, email, push notifications |

### CRM & Contacts

| Module | Backend | Frontend | Routes | Description |
|--------|---------|----------|--------|-------------|
| CRM Core | `crm-system.js` | `components-crm.jsx` | 30 | Contacts, leads, activities |
| CRM Suite | `crm-suite.js` | — | 40 | Enhanced CRM features |
| CRM 360° | `crm-360-engine.js` | `components-crm-360.jsx` | 107 | 360° view, dedup, scoring, CLV |
| Customer Pipeline | `customer-pipeline.js` | — | 20 | Pipeline management |
| CRM Customization | `crm-customization.js` | — | 15 | Industry-specific fields |

### Forms & Surveys

| Module | Backend | Frontend | Routes | Description |
|--------|---------|----------|--------|-------------|
| Form Wizard | `form-wizard.js` | `components-form-wizard.jsx` | 25 | Multi-step forms, fields |
| Survey & Feedback | `survey-feedback.js` | `components-surveys.jsx` | 20 | Surveys, NPS, responses |
| Form Templates | `App.jsx` inline | `components-form-templates.jsx` | 10 | Pre-built form templates |

### Marketing & Social

| Module | Backend | Frontend | Routes | Description |
|--------|---------|----------|--------|-------------|
| Campaigns | `campaigns.js` | `components-campaign-manager.jsx` | 12 | Email campaigns, drip, newsletters |
| Social Media | `social-media-integration.js` | `components-social-media.jsx` | 37 | 8 platforms, posting, analytics |
| Social Advanced | `social-media-advanced.js` | `components-social-advanced.jsx` | 93 | AI auto-reply, DMs, nurturing |
| Marketing Automation | `marketing-automation.js` | — | 25 | Automation rules, triggers |
| A/B Testing | `ab-testing.js` | `components-ab-testing.jsx` | 15 | Split testing framework |
| Funnels | `voip-funnel-blog.js` | `components-funnels.jsx` | 20 | Marketing funnels |
| SEO Suite | `seo-suite.js` | `components-seo-suite.jsx` | 52 | Meta, keywords, schema, GSC |

### Commerce & Operations

| Module | Backend | Frontend | Routes | Description |
|--------|---------|----------|--------|-------------|
| E-Commerce | `ecommerce-full-suite.js` | `components-ecommerce.jsx` | 80 | Products, orders, cart, GST |
| POS System | `pos-system.js` | `components-pos-system.jsx` | 22 | POS, receipts, kitchen |
| Inventory | `inventory-warehouse.js` | `components-inventory-warehouse.jsx` | 18 | Stock, serial tracking, perishables |
| Payments | `payment-integration.js` | `components-payments.jsx` | 30 | Stripe, Razorpay, PayU, PayPal |
| Shipments | `shipment-logistics.js` | `components-shipments.jsx` | 20 | Shipping, tracking |
| Invoices | `invoice-system.js` | `components-invoices.jsx` | 20 | Invoicing, PDF generation |

### System & Admin

| Module | Backend | Frontend | Routes | Description |
|--------|---------|----------|--------|-------------|
| Auth | `server.js` inline | `components-login-enhanced.jsx` | 8 | JWT login, register, password reset |
| Admin Users | `server.js` inline | `components-admin.jsx` | 12 | User management, roles |
| Admin Roles | `App.jsx` inline | `components-admin-roles.jsx` | 10 | Role-based access control |
| Audit Logs | `server.js` inline | `components-audit-logs.jsx` | 8 | Complete audit trail |
| Settings | `server.js` inline | `App.jsx` SettingsPage | 15 | System configuration |
| Team Management | `team-invitations.js` | `components-team-management.jsx` | 8 | Team invitations, roles |
| Maintenance Mode | `maintenance-mode.js` | `components-maintenance-toggle.jsx` | 2 | Site offline toggle |
| Backups | `backup-service.js` | `components-backup-manager.jsx` | 4 | Automated backups, restore |
| Export/Import | `reporting-export.js` | `components-export-import.jsx` | 10 | CSV, full DB export/import |
| Security | `security-hardening.js` | `components-security.jsx` | 20 | Rate limiting, CORS, headers |
| Search | `advanced-search.js` | — | 15 | Global search across entities |
| Reporting | `reporting-export.js` | — | 15 | Reports, dashboards |

### Integrations

| Module | Backend | Frontend | Routes | Description |
|--------|---------|----------|--------|-------------|
| Integrations Hub | `integrations-hub.js` | `components-integrations.jsx` | 50+ | All third-party integrations |
| Webhooks | `workflows.js` | `components-webhooks.jsx` | 20 | Webhook management, retry |
| Google Business | `google-business-integration.js` | — | 15 | GMB integration |
| Microsoft 365 | `microsoft-365-integration.js` | — | 12 | MS Graph API |
| Cloud Storage | `cloud-storage.js` | — | 10 | GCS, S3 upload |
| Public API | `public-api.js` | — | 20 | REST API for integrations |

### Advanced Features

| Module | Backend | Frontend | Routes | Description |
|--------|---------|----------|--------|-------------|
| AI Features | `ai-features.js` | `components-ai.jsx` | 25 | AI chatbot, content generation |
| Workflows | `workflows.js` | `components-workflows.jsx` | 20 | Visual workflow builder |
| Video Conferencing | `video-conferencing.js` | — | 15 | Meeting integration |
| VoIP | `voip-funnel-blog.js` | `components-voip.jsx` | 20 | Call tracking, VoIP |
| Advanced Scheduler | `advanced-scheduler.js` | — | 15 | Advanced scheduling |
| Pharma | `pharma-domain.js` | `components-pharma-domain.jsx` | 25 | Drugs, prescriptions, DUR |
| Industry Templates | `industry-templates.js` | `components-industry-template-builder.jsx` | 17 | 40 industry configs |
| Waitlist | `App.jsx` inline | `components-waitlist.jsx` | 8 | Waitlist management |
| Custom CSS | `App.jsx` inline | `components-global-css.jsx` | 5 | Global CSS editor |
| Fonts | `App.jsx` inline | `components-fonts-manager.jsx` | 5 | Custom font management |
| Analytics Dashboard | `analytics-dashboard.js` | — | 15 | Advanced analytics |

---

## API Reference

### Authentication

All authenticated endpoints require:
```
Authorization: Bearer <JWT_TOKEN>
```

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/login | No | Login with email/password |
| POST | /api/auth/register | No | Create new account |
| POST | /api/auth/forgot-password | No | Request password reset |
| POST | /api/auth/reset-password | No | Reset password with token |

### Pages

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/pages | Yes | List all pages |
| GET | /api/pages/:id | Yes | Get single page |
| POST | /api/pages | Yes | Create page |
| PUT | /api/pages/:id | Yes | Update page |
| DELETE | /api/pages/:id | Yes | Delete page |
| POST | /api/pages/:id/publish | Yes | Publish page |
| POST | /api/pages/:id/unpublish | Yes | Unpublish page |

### Bookings

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/bookings | Yes | List bookings (filter by page/date/status) |
| GET | /api/bookings/:id | Yes | Get single booking |
| PUT | /api/bookings/:id | Yes | Update booking |
| DELETE | /api/bookings/:id | Yes | Delete booking |
| POST | /api/bookings/:id/confirm | Yes | Confirm booking |
| POST | /api/bookings/:id/cancel | Yes | Cancel booking |
| POST | /api/bookings/:id/complete | Yes | Mark as complete |
| POST | /api/bookings/:id/no-show | Yes | Mark as no-show |
| POST | /api/public/:pageId/book | No | Create public booking |
| GET | /api/public/:pageId/availability | No | Get available slots |

### Services & Staff

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/services | Yes | List services |
| POST | /api/services | Yes | Create service |
| PUT | /api/services/:id | Yes | Update service |
| DELETE | /api/services/:id | Yes | Delete service |
| GET | /api/staff | Yes | List staff |
| POST | /api/staff | Yes | Create staff |
| PUT | /api/staff/:id | Yes | Update staff |
| DELETE | /api/staff/:id | Yes | Delete staff |
| GET | /api/staff/:id/schedule | Yes | Get staff schedule |
| PUT | /api/staff/:id/schedule | Yes | Update staff schedule |

### CRM & Contacts

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/contacts | Yes | List contacts |
| POST | /api/contacts | Yes | Create contact |
| PUT | /api/contacts/:id | Yes | Update contact |
| DELETE | /api/contacts/:id | Yes | Delete contact |
| GET | /api/contacts/:id/activities | Yes | Get contact activities |
| POST | /api/contacts/:id/activities | Yes | Add activity |
| GET | /api/contacts/:id/deals | Yes | Get contact deals |
| POST | /api/contacts/import | Yes | Bulk import contacts |
| GET | /api/contacts/export | Yes | Export CSV |
| POST | /api/contacts/deduplicate | Yes | Find duplicates |
| GET | /api/crm/leads | Yes | List leads |
| POST | /api/crm/leads | Yes | Create lead |
| PUT | /api/crm/leads/:id | Yes | Update lead |
| GET | /api/crm/deals | Yes | List deals |
| POST | /api/crm/deals | Yes | Create deal |
| GET | /api/crm/pipeline | Yes | Pipeline view |
| GET | /api/crm/stats | Yes | CRM statistics |

### Forms

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/forms | Yes | List forms |
| POST | /api/forms | Yes | Create form |
| PUT | /api/forms/:id | Yes | Update form |
| DELETE | /api/forms/:id | Yes | Delete form |
| GET | /api/forms/:id/submissions | Yes | Get submissions |
| POST | /api/forms/:id/fields | Yes | Add form field |

### Chat & WhatsApp

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/chat/sessions | Yes | List chat sessions |
| POST | /api/chat/message | Yes | Send chat message |
| GET | /api/chat/messages/:sessionId | Yes | Get messages |
| POST | /api/whatsapp/send | Yes | Send WhatsApp message |
| POST | /api/whatsapp/webhook | No | WhatsApp webhook (Cloud API) |
| GET | /api/whatsapp/templates | Yes | List WA templates |
| POST | /api/whatsapp/templates | Yes | Create WA template |

### Media & Uploads

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/upload | Yes | Upload file (multipart) |
| GET | /api/media | Yes | List media files |
| DELETE | /api/media/:id | Yes | Delete media |
| GET | /api/media/folders | Yes | List folders |

### Notifications

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/notifications | Yes | List notifications |
| POST | /api/notifications/read-all | Yes | Mark all as read |
| GET | /api/notifications/unread-count | Yes | Unread count |
| POST | /api/notifications/push/subscribe | Yes | Subscribe to push |
| DELETE | /api/notifications/push/unsubscribe | Yes | Unsubscribe |
| POST | /api/notifications/push/broadcast | Yes | Broadcast push notification |

### Campaigns & Integrations

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/campaigns | Yes | List campaigns |
| POST | /api/campaigns | Yes | Create campaign |
| PUT | /api/campaigns/:id | Yes | Update campaign |
| DELETE | /api/campaigns/:id | Yes | Delete campaign |
| POST | /api/campaigns/:id/send | Yes | Send campaign |
| GET | /api/integrations | Yes | List integrations |
| POST | /api/integrations/:id | Yes | Save integration |
| POST | /api/integrations/:id/toggle | Yes | Toggle integration |
| DELETE | /api/integrations/:id | Yes | Remove integration |
| POST | /api/integrations/:id/test | Yes | Test connection |

### Team & Admin

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/team/invitations | Yes | List invitations |
| POST | /api/team/invite | Yes | Send invitation |
| DELETE | /api/team/invitations/:id | Yes | Revoke invitation |
| GET | /api/admin/users | Yes | List admin users |
| PUT | /api/admin/users/:id | Yes | Update user |
| DELETE | /api/admin/users/:id | Yes | Delete user |
| GET | /api/admin/activity | Yes | Activity log |
| GET | /api/admin/dashboard-stats | Yes | Dashboard statistics |

### Settings & Billing

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/settings | Yes | Get settings |
| PUT | /api/settings | Yes | Update settings |
| POST | /api/billing/portal-session | Yes | Stripe customer portal |
| GET | /api/billing/subscription | Yes | Get subscription |

### System

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/admin/backups | Yes | List backups |
| POST | /api/admin/backups/create | Yes | Create backup |
| DELETE | /api/admin/backups/:filename | Yes | Delete backup |
| POST | /api/admin/backups/restore/:filename | Yes | Restore backup |
| GET | /api/admin/maintenance | Yes | Get maintenance status |
| POST | /api/admin/maintenance | Yes | Toggle maintenance mode |
| POST | /api/webhooks/stripe | No | Stripe webhook handler |

---

## Frontend Routes

### Admin Panel (Protected)

```
/                           Dashboard
/pages                      Landing pages list
/pages/:id                  Page editor
/pages/:id/preview          Preview (desktop/tablet/mobile)
/services                   Service management
/staff                      Staff management
/leads                      Lead management
/contacts                   Contact management
/bookings                   Booking calendar & list
/forms                      Form builder
/form-wizards               Form wizard builder
/chat-widgets               Chat widget config
/canned-responses           Canned responses
/chat-tags                  Chat tags
/bot-flows                  Bot flow builder
/wa-contacts                WhatsApp contacts
/wa-templates               WhatsApp templates
/quick-replies              Quick replies
/wa-flows                   WhatsApp flows
/qr-codes                   QR codes
/templates                  Template gallery
/theme                      Theme editor
/media                      Media library
/media-enhanced             Enhanced media library
/notifications              Notification center
/workflows                  Workflow builder
/webhooks                   Webhook management
/api-keys                   API key management
/ai-chatbot                 AI chatbot
/ai-content                 AI content generator
/webhook-logs               Webhook delivery logs
/form-templates             Form templates
/coupons                    Coupon management
/taxes                      Tax rate management
/invoices                   Invoice management
/admin-roles                Admin roles
/admin-users                Admin users
/audit-logs                 Audit logs
/export-import              Export/Import
/settings                   System settings
/meetings                   Meeting management
/staff-management           Staff & resources
/invoices-management        Invoice management
/surveys                    Survey management
/ab-testing                 A/B Testing
/notification-settings      Notification preferences
/campaigns                  Campaigns & newsletters
/integrations               Third-party integrations
/backups                    Backup management
/team-management            Team management
/maintenance-toggle         Maintenance mode
/seo-suite                  SEO suite
/analytics-advanced         Analytics dashboard
/social-advanced            Social media advanced
/omnichannel                Omnichannel communication
/crm-360                    360° CRM
/google-business            Google Business
/fonts                      Fonts manager
/global-css                 Global CSS editor
/waitlist                   Waitlist management
/crm/*                      CRM sub-pages
/integrations/*             Integrations hub
/voip/*                     VoIP dashboard
/funnels/*                  Funnel dashboard
/blog-enhanced/*            Enhanced blog
/security/*                 Security dashboard
/marketing/*                Sales & Marketing
/inventory/*                Inventory & Warehouse
/pos/*                      Point of Sale
/pharma/*                   Pharmacy & Pharma
/search                     Search
/payments                   Payments
/shipments                  Shipments
/products                   Products
/ui-customize               UI Customize
/gallery                    Gallery
/blog                       Blog CMS
```

### Public Routes (No Auth)

```
/book/:pageId               Public booking page
/manage/:token              Manage booking
/booking/:token             Customer self-service portal
/invite/accept              Team invitation acceptance
/login                       Login page
/forgot-password             Password reset request
/password-reset              Password reset form
/verify-email                Email verification
/privacy                     Privacy policy
/terms                       Terms of service
/maintenance                 Maintenance mode page
```

---

## Deployment

### VPS / Cloud (Ubuntu)

```bash
# 1. Server setup
ssh root@your-server-ip
apt update && apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
apt install -y nodejs nginx pm2 git

# 2. Deploy
git clone <repo> && cd bookme-landing
cd backend && npm install --production
cd ../frontend && npm install && npm run build

# 3. Configure
cd ../backend
cp .env.example .env
# Edit .env

# 4. Start with PM2
cd /var/www/bookme/backend
pm2 start server.js --name bookme
pm2 startup systemd && pm2 save
```

### Nginx Configuration

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    root /var/www/bookme/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        client_max_body_size 50M;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### SSL

```bash
certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for complete deployment guides including Docker, Railway, Render, cPanel, and more.

---

## Configuration

### Backend (.env)

```env
# Required
PORT=3001
JWT_SECRET=<your-secret-key-here>

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM=noreply@yourdomain.com

# URLs
FRONTEND_URL=http://localhost:3000
BASE_URL=https://yourdomain.com

# Payments (optional)
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PUBLISHABLE_KEY=

# Push Notifications (optional)
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=

# Other
BCRYPT_ROUNDS=12
CORS_ORIGIN=*
```

### Frontend (.env)

```env
VITE_API_URL=http://localhost:3001
```

---

## Developer Guide

### Creating a New Patch

1. Create `backend/patches/my-feature.js`:
```javascript
module.exports.schema = `CREATE TABLE IF NOT EXISTS my_feature (...)`;
module.exports.seed = function(db) { /* defaults */ };
module.exports = function(app, db, auth, audit, uuidv4) {
  app.get('/api/my-feature', auth, handler);
};
```

2. Create `frontend/src/components-my-feature.jsx`:
```jsx
export default function MyFeature() { /* React component */ }
```

3. Add to `App.jsx`:
```jsx
import MyFeature from './components-my-feature.jsx';
// Add route:
<Route path="my-feature" element={<ModulePage title="My Feature" icon="⭐"><MyFeature /></ModulePage>} />
// Add nav item:
{ path: '/my-feature', label: 'My Feature', icon: '⭐' }
```

4. Restart — auto-loader picks it up!

### Database Migrations

All patches use `CREATE TABLE IF NOT EXISTS` — no migration needed. Tables are created automatically on startup.

### Adding a Frontend Component

1. Create `frontend/src/components-my-component.jsx`
2. Import in `App.jsx`
3. Add route and navigation item
4. Use `useApi()` hook for API calls:
```jsx
const { data, loading, error } = useApi('/api/my-endpoint');
```

### API Client Pattern

```jsx
import { useState, useEffect } from 'react';

function MyComponent() {
  const [data, setData] = useState([]);
  const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const token = localStorage.getItem('bookme_token');
    const res = await fetch(`${API}/my-endpoint`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    setData(await res.json());
  }

  // ...
}
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Database is locked" | Enable WAL: `PRAGMA journal_mode=WAL;` |
| "Module not found" | Run `npm install` in backend and frontend |
| "JWT expired" | User needs to re-login (24h default) |
| "Rate limited" | Wait 15 minutes |
| "Port already in use" | Change PORT in .env or kill process |
| "Upload failed" | Check uploads/ directory permissions (755) |
| "Email not sending" | Verify SMTP credentials in .env |
| "Frontend 404 on refresh" | Ensure Nginx SPA fallback configured |
| "CORS error" | Set CORS_ORIGIN in .env |

### Debug Mode

```bash
# Backend
LOG_LEVEL=debug node server.js

# Frontend
npm run dev -- --verbose
```

### Database Debug

```bash
sqlite3 data/bookme.db
.tables
.schema bookings
SELECT * FROM pages;
```

---

## Documentation

| Document | Description |
|----------|-------------|
| [API.md](docs/API.md) | Complete API reference with all endpoints |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture and flow diagrams |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | Deployment guides for all platforms |
| [README.md](README.md) | This file — project overview and quick start |

---

## License

Proprietary. All rights reserved.

## Support

For issues, questions, or feature requests, contact your system administrator.

---

*BookMe Landing Platform v2.0 — 70+ features, 50+ modules, 300+ API routes*
