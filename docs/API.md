# BookMe Landing Platform — Developer Documentation

> Version: v2.0 — Generated: 2025
> Stack: Node.js + Express + SQLite (better-sqlite3) + React (Vite)
> Auth: JWT (HS256) + bcrypt

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Database Schema](#2-database-schema)
3. [API Reference](#3-api-reference)
4. [Frontend Routes](#4-frontend-routes)
5. [Module & Patch System](#5-module--patch-system)
6. [Authentication & Security](#6-authentication--security)
7. [Real-time (WebSocket)](#7-real-time-websocket)
8. [File Upload & Media](#8-file-upload--media)
9. [Integrations & Webhooks](#9-integrations--webhooks)
10. [Deployment Guide](#10-deployment-guide)
11. [Environment Variables](#11-environment-variables)
12. [Troubleshooting](#12-troubleshooting)
13. [Feature Reference Matrix](#13-feature-reference-matrix)

---

## 1. Architecture Overview

### System Diagram

```
┌─────────────┐     HTTPS      ┌──────────────────┐     SQLite     ┌──────────┐
│   Browser   │ ──────────────>│   Express Server │ <────────────> │ bookme.db│
│ (React SPA) │               │   (Node.js)      │                │          │
└──────┬──────┘               └────────┬─────────┘                └──────────┘
       │                               │
       │    WebSocket (wss://)         │
       ├───────────────────────────────┤
       │                               ▼
       │                     ┌──────────────────┐
       │                     │  Patch Modules   │
       │                     │  (50+ modules)   │
       │                     └──────────────────┘
       │
       │    Public API (optional)
       ├───────────────────────────────►
       │                        External Services
       ▼
  Mobile Apps
  Third-party
```

### Request Flow

```
Client Request
    │
    ▼
CORS Middleware          ← Allow only configured origins
    │
    ▼
Rate Limiter            ← 100 req/15min per IP
    │
    ▼
Correlation ID          ← Generate X-Correlation-ID
    │
    ▼
Auth Middleware          ← Verify JWT Bearer token
    │                       (skipped for public routes)
    ▼
Audit Logger            ← Log to pino + DB audit_log
    │
    ▼
Route Handler           ← Patch module endpoint
    │
    ▼
Database (better-sqlite3) ← WAL mode for concurrency
    │
    ▼
JSON Response
```

### Directory Structure

```
bookme-landing/
├── backend/
│   ├── server.js                    ← Entry point (4,318 lines, loads all modules)
│   ├── package.json                 ← Dependencies
│   ├── .env                         ← Config (not in repo)
│   ├── .env.example                 ← Template
│   ├── data/
│   │   └── bookme.db                ← SQLite database (auto-created)
│   ├── uploads/                     ← User uploads
│   ├── backups/                     ← Auto-generated DB backups
│   ├── patches/                     ← 73 feature modules (plug-and-play)
│   │   ├── public-endpoints.js      ← No-auth routes (booking, reset)
│   │   ├── team-invitations.js      ← Team management
│   │   ├── maintenance-mode.js      ← Maintenance toggle
│   │   ├── campaigns.js             ← Email campaigns
│   │   ├── integrations-api.js      ← Third-party integrations
│   │   └── ... (68 more)
│   ├── services/                    ← Reusable services
│   │   ├── push-notifications.js    ← Web Push (W3C)
│   │   ├── backup-service.js        ← Scheduled backups
│   │   └── whatsapp.js              ← WhatsApp Cloud API
│   ├── middlewares/                  ← Express middleware
│   │   ├── auth.js                  ← JWT verification
│   │   ├── logging.js               ← Structured logging
│   │   ├── correlation.js           ← Request correlation IDs
│   │   └── userRateLimit.js         ← Per-user rate limiting
│   ├── config/                      ← Config modules
│   │   ├── database.js              ← SQLite connection
│   │   ├── email.js                 ← Nodemailer setup
│   │   └── storage.js               ← File upload config
│   └── routes/                      ← Legacy route files (deprecated)
│
├── frontend/
│   ├── index.html                   ← Vite entry
│   ├── vite.config.js               ← Build config
│   ├── package.json                 ← Dependencies
│   ├── .env                         ← VITE_API_URL etc.
│   └── src/
│       ├── App.jsx                  ← Main app (1,690 lines, 70+ routes)
│       ├── main.jsx                 ← React entry
│       ├── utils/
│       │   └── api-client.js        ← API wrapper
│       ├── components-*.jsx         ← Feature components (70 files)
│       └── pages-*.jsx              ← Page components (10 files)
│
├── README.md                        ← This file
├── docs/
│   ├── API.md                       ← API reference (this doc)
│   ├── DEPLOYMENT.md                ← Deployment guide
│   └── ARCHITECTURE.md              ← This file
└── .gitignore
```

---

## 2. Database Schema

### Core Tables (always created)

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `admins` | Admin users | id, email, password, name, role, plan |
| `settings` | Key-value config | key, value |
| `templates` | Page templates | id, name, category, content, theme |
| `pages` | Landing pages | id, title, slug, content, theme, settings, is_published |
| `sections` | Page sections | id, page_id, type, content, sort_order |
| `services` | Bookable services | id, name, duration, price, page_id |
| `bookings` | Appointments | id, page_id, service_id, staff_id, date, time_slot, visitor_name, visitor_email, visitor_phone, notes, status, manage_token, reschedule_token |
| `staff` | Team members | id, name, role, email, color, page_id |
| `contacts` | CRM contacts | id, name, email, phone, company, tags, lead_score |
| `audit_log` | Audit trail | id, admin_id, action, details, ip_address, created_at |
| `notifications` | User notifications | id, admin_id, title, body, type, read, data |
| `password_reset_tokens` | Password reset | id, admin_id, token, expires_at, used |
| `email_verifications` | Email verification | id, admin_id, email, token, expires_at, used |
| `push_subscriptions` | Web Push | id, admin_id, endpoint, p256dh, auth |
| `user_rate_limits` | Rate limiting | key, count, reset_at |

### Module Tables (created by patches)

| Patch | Tables Added |
|-------|-------------|
| `campaigns.js` | campaigns |
| `integrations-api.js` | integration_configs |
| `team-invitations.js` | team_invitations |
| `maintenance-mode.js` | maintenance_mode |
| `backup-management.js` | backups |
| `crm-suite.js` | crm_users, crm_leads, crm_deals, crm_activities |
| `crm-360-engine.js` | crm_360_contacts, crm_segments, crm_tags |
| `ecommerce-full-suite.js` | products, orders, cart_items, payments, invoices |
| `pos-system.js` | pos_transactions, pos_cash_drawers |
| `inventory-warehouse.js` | inventory_items, inventory_movements |
| `shipment-logistics.js` | shipments, shipment_tracking |
| `pharma-domain.js` | drugs, prescriptions, drug_interactions |
| `social-media-integration.js` | social_posts, social_campaigns |
| `omnichannel-communication.js` | conversations, messages, channels |
| `seo-suite.js` | seo_meta, seo_keywords |
| `analytics-advanced.js` | analytics_events, analytics_reports |
| `workflows.js` | workflows, workflow_executions |
| `webhooks.js` | webhooks, webhook_deliveries |
| `video-conferencing.js` | meetings_enhanced, meeting_recordings |

---

## 3. API Reference

### Base URL

| Environment | URL |
|-------------|-----|
| Development | `http://localhost:3001` |
| Production | `https://yourdomain.com` |

All authenticated endpoints require:
```
Authorization: Bearer <JWT_TOKEN>
```

### 3.1 Authentication

#### POST /api/auth/login
```json
// Request
{
  "email": "admin@bookme.local",
  "password": "your-password"
}

// Response
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "admin": { "id": "...", "email": "...", "name": "...", "role": "admin" }
}
```

#### POST /api/auth/register
```json
// Request
{
  "email": "new@example.com",
  "password": "secure-password-12+",
  "name": "User Name"
}

// Response
{ "token": "...", "admin": {...} }
```

#### POST /api/auth/forgot-password
```json
// Request
{ "email": "admin@example.com" }
// Always returns 200 (prevents email enumeration)
```

#### POST /api/auth/reset-password
```json
// Request
{ "token": "reset-token", "password": "new-password-12+" }
```

### 3.2 Pages & Landing Pages

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/pages | Yes | List all pages |
| GET | /api/pages/:id | Yes | Get single page |
| POST | /api/pages | Yes | Create page |
| PUT | /api/pages/:id | Yes | Update page |
| DELETE | /api/pages/:id | Yes | Delete page |
| POST | /api/pages/:id/publish | Yes | Publish page |
| POST | /api/pages/:id/unpublish | Yes | Unpublish page |

#### POST /api/pages (Create)
```json
{
  "title": "My Landing Page",
  "slug": "my-page",
  "content": { ... },
  "theme": { ... },
  "settings": { ... },
  "is_published": false
}
```

### 3.3 Bookings

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/bookings | Yes | List bookings (filter by page_id, date, status) |
| GET | /api/bookings/:id | Yes | Get single booking |
| PUT | /api/bookings/:id | Yes | Update booking |
| DELETE | /api/bookings/:id | Yes | Delete booking |
| POST | /api/bookings/:id/confirm | Yes | Confirm booking |
| POST | /api/bookings/:id/cancel | Yes | Cancel booking |
| POST | /api/bookings/:id/complete | Yes | Mark complete |
| POST | /api/bookings/:id/no-show | Yes | Mark no-show |

#### Public (no auth)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/public/:pageId/book | No | Create booking |
| GET | /api/public/:pageId/availability | No | Get available slots |
| GET | /api/public/booking/:token | No | View booking by token |
| POST | /api/public/booking/:token/cancel | No | Cancel booking |
| POST | /api/public/booking/:token/reschedule | No | Reschedule booking |

#### POST /api/public/:pageId/book
```json
{
  "service_id": "...",
  "staff_id": "...",
  "date": "2025-10-15",
  "time_slot": "10:00",
  "visitor_name": "John Doe",
  "visitor_email": "john@example.com",
  "visitor_phone": "+1234567890",
  "notes": "Optional notes"
}
```

### 3.4 Services

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/services | Yes | List services |
| POST | /api/services | Yes | Create service |
| PUT | /api/services/:id | Yes | Update service |
| DELETE | /api/services/:id | Yes | Delete service |

### 3.5 Staff

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/staff | Yes | List staff |
| POST | /api/staff | Yes | Create staff |
| PUT | /api/staff/:id | Yes | Update staff |
| DELETE | /api/staff/:id | Yes | Delete staff |
| GET | /api/staff/:id/schedule | Yes | Get schedule |
| PUT | /api/staff/:id/schedule | Yes | Update schedule |

### 3.6 Contacts / CRM

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/contacts | Yes | List contacts |
| POST | /api/contacts | Yes | Create contact |
| PUT | /api/contacts/:id | Yes | Update contact |
| DELETE | /api/contacts/:id | Yes | Delete contact |
| GET | /api/contacts/:id/activities | Yes | Get activities |
| POST | /api/contacts/:id/activities | Yes | Add activity |
| GET | /api/contacts/:id/deals | Yes | Get deals |
| POST | /api/contacts/:id/deals | Yes | Create deal |
| POST | /api/contacts/import | Yes | Bulk import |
| GET | /api/contacts/export | Yes | Export CSV |
| POST | /api/contacts/deduplicate | Yes | Find duplicates |

### 3.7 Forms & Fields

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/forms | Yes | List forms |
| POST | /api/forms | Yes | Create form |
| PUT | /api/forms/:id | Yes | Update form |
| DELETE | /api/forms/:id | Yes | Delete form |
| GET | /api/forms/:id/submissions | Yes | Get submissions |
| GET | /api/forms/:id/fields | Yes | Get form fields |
| POST | /api/forms/:id/fields | Yes | Add form field |

### 3.8 Chat & WhatsApp

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/chat/sessions | Yes | List chat sessions |
| POST | /api/chat/message | Yes | Send message |
| GET | /api/chat/messages/:sessionId | Yes | Get messages |
| POST | /api/whatsapp/send | Yes | Send WhatsApp message |
| POST | /api/whatsapp/webhook | No | WhatsApp webhook (Cloud API) |
| GET | /api/whatsapp/templates | Yes | List templates |
| POST | /api/whatsapp/templates | Yes | Create template |

### 3.9 Templates & Theme

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/templates | Yes | List templates |
| POST | /api/templates | Yes | Create template |
| PUT | /api/templates/:id | Yes | Update template |
| DELETE | /api/templates/:id | Yes | Delete template |

### 3.10 Media & Uploads

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/upload | Yes | Upload file (multipart/form-data) |
| GET | /api/media | Yes | List media |
| DELETE | /api/media/:id | Yes | Delete media |

### 3.11 Notifications

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/notifications | Yes | List notifications |
| POST | /api/notifications/read-all | Yes | Mark all as read |
| GET | /api/notifications/unread-count | Yes | Get unread count |

#### Push Notifications
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/notifications/push/subscribe | Yes | Subscribe to push |
| DELETE | /api/notifications/push/unsubscribe | Yes | Unsubscribe |
| POST | /api/notifications/push/broadcast | Yes | Broadcast (admin) |

### 3.12 Campaigns & Newsletters

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/campaigns | Yes | List campaigns |
| POST | /api/campaigns | Yes | Create campaign |
| PUT | /api/campaigns/:id | Yes | Update campaign |
| DELETE | /api/campaigns/:id | Yes | Delete campaign |
| POST | /api/campaigns/:id/send | Yes | Send campaign |

### 3.13 Integrations

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/integrations | Yes | List all integration configs |
| POST | /api/integrations/:id | Yes | Save integration config |
| POST | /api/integrations/:id/toggle | Yes | Enable/disable integration |
| DELETE | /api/integrations/:id | Yes | Remove integration |
| POST | /api/integrations/:id/test | Yes | Test connection |

### 3.14 Team Management

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/team/invitations | Yes | List invitations |
| POST | /api/team/invite | Yes | Send invitation |
| DELETE | /api/team/invitations/:id | Yes | Revoke invitation |
| POST | /api/team/invitations/:id/resend | Yes | Resend invitation |
| GET | /api/team/invitations/:token/validate | No | Validate token |
| POST | /api/team/invitations/accept | No | Accept invitation |

### 3.15 Backups

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/admin/backups | Yes | List backups |
| POST | /api/admin/backups/create | Yes | Create backup now |
| POST | /api/admin/backups/restore/:filename | Yes | Restore backup |
| DELETE | /api/admin/backups/:filename | Yes | Delete backup |

### 3.16 Maintenance Mode

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/admin/maintenance | Yes | Get status |
| POST | /api/admin/maintenance | Yes | Toggle mode |

### 3.17 Billing (Stripe)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/billing/portal-session | Yes | Open Stripe customer portal |
| GET | /api/billing/subscription | Yes | Get current subscription |
| POST | /api/webhooks/stripe | No | Stripe webhook handler |

### 3.18 CRM (Complete)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/crm/leads | Yes | List leads |
| POST | /api/crm/leads | Yes | Create lead |
| PUT | /api/crm/leads/:id | Yes | Update lead |
| DELETE | /api/crm/leads/:id | Yes | Delete lead |
| GET | /api/crm/deals | Yes | List deals |
| POST | /api/crm/deals | Yes | Create deal |
| PUT | /api/crm/deals/:id | Yes | Update deal |
| GET | /api/crm/activities | Yes | List activities |
| POST | /api/crm/activities | Yes | Create activity |
| GET | /api/crm/pipeline | Yes | Pipeline view |
| GET | /api/crm/stats | Yes | CRM statistics |
| GET | /api/crm/targets | Yes | List targets |
| POST | /api/crm/targets | Yes | Create target |
| POST | /api/crm/leads/assign-auto | Yes | Auto-assign lead |

### 3.19 Settings

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/settings | Yes | Get all settings |
| PUT | /api/settings | Yes | Update setting (bulk) |
| PUT | /api/settings/:key | Yes | Update single setting |
| GET | /api/settings/:key | Yes | Get single setting |
| GET | /api/admin/users | Yes | List admin users |
| PUT | /api/admin/users/:id | Yes | Update user |
| DELETE | /api/admin/users/:id | Yes | Delete user |
| GET | /api/admin/activity | Yes | Admin activity log |
| GET | /api/admin/dashboard-stats | Yes | Dashboard statistics |

### 3.20 Webhooks

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/webhooks | Yes | List webhooks |
| POST | /api/webhooks | Yes | Create webhook |
| PUT | /api/webhooks/:id | Yes | Update webhook |
| DELETE | /api/webhooks/:id | Yes | Delete webhook |
| POST | /api/webhooks/:id/test | Yes | Test webhook |
| GET | /api/webhooks/:id/logs | Yes | Delivery logs |

### 3.21 API Keys

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/api-keys | Yes | List API keys |
| POST | /api/api-keys | Yes | Create API key |
| DELETE | /api/api-keys/:id | Yes | Revoke API key |

### 3.22 Workflows

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/workflows | Yes | List workflows |
| POST | /api/workflows | Yes | Create workflow |
| PUT | /api/workflows/:id | Yes | Update workflow |
| DELETE | /api/workflows/:id | Yes | Delete workflow |
| POST | /api/workflows/:id/execute | Yes | Execute workflow |

### 3.23 Invoices

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/invoices | Yes | List invoices |
| POST | /api/invoices | Yes | Create invoice |
| GET | /api/invoices/:id | Yes | Get invoice |
| PUT | /api/invoices/:id | Yes | Update invoice |
| DELETE | /api/invoices/:id | Yes | Delete invoice |
| GET | /api/invoices/:id/pdf | Yes | Generate PDF |

### 3.24 Surveys & Feedback

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/surveys | Yes | List surveys |
| POST | /api/surveys | Yes | Create survey |
| GET | /api/surveys/:id/responses | Yes | Get responses |
| POST | /api/surveys/:id/responses | No | Submit response (public) |

### 3.25 Media Library

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/media | Yes | List media |
| POST | /api/media/upload | Yes | Upload media |
| DELETE | /api/media/:id | Yes | Delete media |
| GET | /api/media/folders | Yes | List folders |
| POST | /api/media/folders | Yes | Create folder |

### 3.26 E-Commerce

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/products | Yes | List products |
| POST | /api/products | Yes | Create product |
| PUT | /api/products/:id | Yes | Update product |
| DELETE | /api/products/:id | Yes | Delete product |
| GET | /api/orders | Yes | List orders |
| POST | /api/orders | Yes | Create order |
| PUT | /api/orders/:id | Yes | Update order |
| GET | /api/cart | Yes | Get cart |
| POST | /api/cart/add | Yes | Add to cart |

### 3.27 Blog CMS

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/blog/posts | Yes | List posts |
| POST | /api/blog/posts | Yes | Create post |
| PUT | /api/blog/posts/:id | Yes | Update post |
| DELETE | /api/blog/posts/:id | Yes | Delete post |
| POST | /api/blog/posts/:id/publish | Yes | Publish post |

### 3.28 SEO Suite

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/seo/meta | Yes | Get SEO meta |
| PUT | /api/seo/meta/:pageId | Yes | Update SEO meta |
| GET | /api/seo/keywords | Yes | List keywords |
| POST | /api/seo/keywords | Yes | Add keyword |

### 3.29 Social Media

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/social/posts | Yes | List posts |
| POST | /api/social/posts | Yes | Create post |
| POST | /api/social/posts/:id/publish | Yes | Publish to platform |
| GET | /api/social/accounts | Yes | Connected accounts |
| POST | /api/social/accounts | Yes | Connect account |

### 3.30 Analytics

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/analytics/events | Yes | List events |
| POST | /api/analytics/events | No | Track event (public) |
| GET | /api/analytics/reports | Yes | Generate reports |
| GET | /api/analytics/dashboard | Yes | Dashboard data |

### 3.31 Export/Import

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/export/contacts | Yes | Export contacts CSV |
| POST | /api/export/bookings | Yes | Export bookings CSV |
| POST | /api/import/contacts | Yes | Import contacts |
| POST | /api/import/bookings | Yes | Import bookings |
| GET | /api/export/all | Yes | Full database export |

---

## 4. Frontend Routes

### Admin Routes (Protected)

| Path | Component | Icon |
|------|-----------|------|
| / | DashboardOverview | 📊 |
| /pages | SectionBuilder | 📄 |
| /pages/:id | PageEditor | ✏️ |
| /pages/:id/preview | LandingPreviewPage | 👁️ |
| /services | ServicesManager | 📋 |
| /staff | StaffManager | 👥 |
| /leads | LeadManager | 🎯 |
| /contacts | ContactManager | 👤 |
| /bookings | BookingManager | 📅 |
| /forms | FormBuilder | 📋 |
| /form-wizards | FormWizardBuilder | 📋 |
| /chat | ChatWidgetsManager | 💬 |
| /chat-widgets | ChatWidgetsManager | 💬 |
| /canned-responses | CannedResponsesManager | ⚡ |
| /chat-tags | ChatTagsManager | 🏷️ |
| /bot-flows | BotFlowsManager | 🤖 |
| /wa-contacts | WAContactsManager | 📱 |
| /wa-templates | WATemplatesManager | 💬 |
| /quick-replies | QuickRepliesManager | 💬 |
| /wa-flows | WAFlowsManager | 🔄 |
| /qr-codes | WAQRCodes | 📲 |
| /templates | TemplateGallery | 🎨 |
| /theme | ThemeEditor | 🎨 |
| /media | MediaLibrary | 🖼️ |
| /media-enhanced | MediaLibraryEnhanced | 🖼️ |
| /notifications | NotificationCenter | 🔔 |
| /workflows | WorkflowBuilder | ⚡ |
| /webhooks | WebhooksManager | 🪝 |
| /api-keys | APIManager | 🔑 |
| /ai-chatbot | AIChatbot | 🤖 |
| /ai-content | AIContentGenerator | ✨ |
| /webhook-logs | WebhookLogs | 📋 |
| /form-templates | FormTemplatesManager | 📋 |
| /coupons | CouponsManager | 🎟️ |
| /taxes | TaxRatesManager | 💰 |
| /invoices | InvoicesManager | 🧾 |
| /admin-roles | AdminRolesManager | 🔐 |
| /admin-users | AdminUsersManager | 👤 |
| /audit-logs | AuditLogsViewer | 📋 |
| /export-import | AdminExportImport | 📤 |
| /settings | SettingsPage | ⚙️ |
| /meetings | MeetingManagement | 📅 |
| /staff-management | StaffManagement | 👥 |
| /invoices-management | InvoiceManagement | 🧾 |
| /surveys | SurveyManagement | 📊 |
| /ab-testing | ABTestingPanel | 🧪 |
| /notification-settings | NotificationPreferences | 🔔 |
| /campaigns | CampaignManager | 📧 |
| /integrations | IntegrationsPanel | 🔌 |
| /backups | BackupManager | 💾 |
| /team-management | TeamManagement | 👥 |
| /maintenance-toggle | MaintenanceToggle | 🔧 |
| /seo-suite | SEOSuite | 🔍 |
| /analytics-advanced | AnalyticsDashboard | 📊 |
| /social-advanced | SocialMediaAdvanced | 🚀 |
| /omnichannel | OmnichannelCommunication | 📡 |
| /crm-360 | CRM360 | 🎯 |
| /google-business | GoogleBusinessPanel | ⭐ |
| /fonts | FontsManager | 🔤 |
| /global-css | GlobalPageCSS | 🎨 |
| /waitlist | WaitlistManager | ⏳ |
| /crm/* | CrmPage | 🏢 |
| /integrations/* | IntegrationsHub | 🔌 |
| /voip/* | VoipDashboard | 📞 |
| /funnels/* | FunnelDashboard | 🔄 |
| /blog-enhanced/* | BlogEnhanced | 📝 |
| /security/* | SecurityDashboard | 🔒 |
| /marketing/* | SalesMarketing | 📢 |
| /inventory/* | InventoryWarehouse | 📦 |
| /pos/* | POSSystem | 💰 |
| /pharma/* | PharmaDomain | 💊 |
| /search | SearchPanel | 🔍 |
| /payments | PaymentPanel | 💳 |
| /shipments | ShipmentPanel | 📦 |
| /products | ProductsManager | 📦 |
| /ui-customize | UICustomize | 🎨 |
| /gallery | GalleryManager | 🖼️ |
| /blog | BlogCMS | 📝 |

### Public Routes (No Auth)

| Path | Component | Description |
|------|-----------|-------------|
| /book/:pageId | PublicBookingPage | Public booking page |
| /manage/:token | PublicBookingPage | Manage booking |
| /booking/:token | CustomerPortal | Self-service portal |
| /invite/accept | InviteAcceptPage | Team invitation |
| /login | EnhancedLoginPage | Login page |
| /forgot-password | EnhancedLoginPage | Password reset request |
| /password-reset | EnhancedLoginPage | Password reset form |
| /verify-email | EnhancedLoginPage | Email verification |
| /privacy | PrivacyPage | Privacy policy |
| /terms | TermsPage | Terms of service |
| /maintenance | MaintenancePage | Maintenance mode page |

---

## 5. Module & Patch System

### How Patches Work

Each patch file follows this pattern:

```javascript
// 1. Schema (optional) — CREATE TABLE statements
module.exports.schema = `
  CREATE TABLE IF NOT EXISTS my_feature (
    id TEXT PRIMARY KEY,
    ...
  )
`;

// 2. Seed data (optional) — default records
module.exports.seed = function(db) {
  // Insert defaults
};

// 3. Init function — registers routes
module.exports = function init(app, db, auth, audit, uuidv4) {
  // Define routes
  app.get('/api/my-feature', auth, (req, res) => { ... });
  app.post('/api/my-feature', auth, (req, res) => { ... });
};
```

### Loading Order

1. **Core schema** — Created in `server.js` SCHEMA variable
2. **Explicitly loaded patches** — Lines 543-680 in server.js
3. **Auto-loaded patches** — Lines 687-730 auto-discover and load remaining patches
4. **Seed defaults** — Settings, templates, admin user

### Creating a New Patch

1. Create `backend/patches/my-feature.js`:
```javascript
module.exports.schema = `CREATE TABLE IF NOT EXISTS my_feature (...)`;
module.exports.seed = function(db) { /* defaults */ };
module.exports = function(app, db, auth, audit, uuidv4) {
  app.get('/api/my-feature', auth, handler);
  app.post('/api/my-feature', auth, handler);
};
```

2. Create `frontend/src/components-my-feature.jsx`:
```jsx
export default function MyFeature() { /* React component */ }
```

3. Add route to `App.jsx`:
```jsx
<Route path="my-feature" element={<ModulePage title="My Feature" icon="⭐"><MyFeature /></ModulePage>} />
```

4. Add navigation item in `App.jsx` navItems array

No other changes needed — the auto-loader will pick up the patch.

---

## 6. Authentication & Security

### JWT Flow

```
Login → POST /api/auth/login
  → Verify credentials
  → Generate JWT (24h expiry)
  → Return token

Authenticated Request:
  Header: Authorization: Bearer <token>
  → Middleware verifies JWT
  → req.user populated with admin data
  → Route handler executes
```

### Password Requirements
- Minimum 12 characters
- Bcrypt with configurable rounds (default: 12)

### Rate Limiting
- **Public routes**: 5 requests per 15 minutes per IP
- **Auth routes**: 10 requests per 15 minutes per IP
- **Protected routes**: 100 requests per 15 minutes per user

### Security Headers
- Correlation ID on every request
- Structured audit logging
- SQL injection prevention (prepared statements only)
- CORS origin whitelist
- Helmet-ready (add helmet.js for production)

---

## 7. Real-time (WebSocket)

```
Client              Server
  │                    │
  │  ← ws://connect    │
  ├────────────────────>│
  │   authenticated    │
  │                    │
  │   ← booking update │
  │   ← chat message   │
  │   ← notification   │
```

### WebSocket Events
- `booking_created` — New booking notification
- `booking_updated` — Booking status change
- `chat_message` — New chat message
- `notification` — Admin notification
- `lead_assigned` — New lead assignment

---

## 8. File Upload & Media

### Upload Endpoint
```
POST /api/upload
Content-Type: multipart/form-data
Authorization: Bearer <token>

Body: file=<binary>
Query: ?type=image|document|video&folder=<name>
```

### Supported Formats
- **Images**: jpg, png, gif, webp, svg (max 10MB)
- **Documents**: pdf, doc, docx (max 25MB)
- **Video**: mp4, webm (max 100MB)

### Storage
- Default: Local filesystem (`uploads/`)
- Optional: Google Cloud Storage (GCS)
- Images auto-resized with Sharp

---

## 9. Integrations & Webhooks

### Supported Integrations

| Integration | Type | Fields Required |
|-------------|------|-----------------|
| Slack | Notifications | webhook_url, channel |
| Zapier | Automation | webhook_url |
| QuickBooks | Accounting | client_id, client_secret, realm_id |
| Google Calendar | Scheduling | client_id, client_secret |
| Microsoft Teams | Notifications | webhook_url |
| SendGrid | Email | api_key, sender_email |
| Twilio | SMS | account_sid, auth_token, from_number |
| Trello | Task Management | api_key, token, board_id, list_id |
| Asana | Task Management | access_token, project_id |
| Stripe | Payments | secret_key, webhook_secret |
| WhatsApp Cloud | Messaging | access_token, phone_number_id |
| Firebase | Push Notifications | service_account_key |

### Webhook Configuration

```json
{
  "url": "https://your-app.com/api/webhook",
  "events": ["booking.created", "booking.cancelled", "contact.created"],
  "secret": "your-webhook-secret",
  "active": true
}
```

### Webhook Payload Format
```json
{
  "event": "booking.created",
  "timestamp": "2025-10-15T10:00:00Z",
  "data": { "booking_id": "...", "service": "...", "date": "..." },
  "signature": "sha256=<hash>"
}
```

---

## 10. Deployment Guide

### Option A: VPS / Cloud (Ubuntu 22.04+)

```bash
# 1. Clone repo
git clone <repo> && cd bookme-landing

# 2. Install dependencies
cd backend && npm install --production
cd ../frontend && npm install && npm run build

# 3. Configure environment
cd ../backend
cp .env.example .env
# Edit .env with your values

# 4. Start with PM2
npm install -g pm2
pm2 start server.js --name bookme

# 5. Setup Nginx reverse proxy
# See DEPLOYMENT.md for Nginx config

# 6. Enable SSL with Let's Encrypt
certbot --nginx -d yourdomain.com
```

### Option B: Shared Hosting (cPanel)

```bash
# 1. Upload via FTP/SFTP
# 2. Run npm install in backend directory via SSH or cPanel Terminal
# 3. Setup .env
# 4. Use cPanel's Node.js app or setup cron for PM2
# 5. Point domain to frontend/dist/ folder
```

### Option C: Docker

```bash
docker build -t bookme .
docker run -p 3001:3001 -v ./data:/app/data bookme
```

### Option D: Railway / Render / Fly.io

```bash
# Railway
railway init && railway up

# Render
# Connect GitHub repo, set build/start commands:
# Build: cd frontend && npm install && npm run build
# Start: cd backend && npm install && node server.js
```

---

## 11. Environment Variables

### Backend (.env)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| PORT | No | 3001 | Server port |
| JWT_SECRET | Yes | — | Secret for JWT signing |
| SMTP_HOST | No | — | SMTP server host |
| SMTP_PORT | No | 587 | SMTP server port |
| SMTP_USER | No | — | SMTP username |
| SMTP_PASS | No | — | SMTP password |
| EMAIL_FROM | No | noreply@yourdomain.com | Sender email |
| FRONTEND_URL | No | http://localhost:3000 | Frontend URL |
| BASE_URL | No | https://yourdomain.com | Public base URL |
| STRIPE_SECRET_KEY | No | — | Stripe secret key |
| STRIPE_WEBHOOK_SECRET | No | — | Stripe webhook secret |
| STRIPE_PUBLISHABLE_KEY | No | — | Stripe publishable key |
| VAPID_PUBLIC_KEY | No | — | Web Push VAPID public key |
| VAPID_PRIVATE_KEY | No | — | Web Push VAPID private key |
| GCS_BUCKET | No | — | Google Cloud Storage bucket |
| GOOGLE_APPLICATION_CREDENTIALS | No | — | GCS service account key path |
| BCRYPT_ROUNDS | No | 12 | Password hashing rounds |
| CORS_ORIGIN | No | * | CORS allowed origin |

### Frontend (.env)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| VITE_API_URL | No | http://localhost:3001 | Backend API URL |

---

## 12. Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| "Database is locked" | Enable WAL mode: `PRAGMA journal_mode=WAL;` |
| "Module not found" | Run `npm install` in backend and frontend |
| "JWT expired" | User needs to log in again (24h default) |
| "Rate limited" | Wait 15 minutes or configure higher limits |
| "Port already in use" | Change PORT in .env or kill process |
| "Upload failed" | Check uploads/ directory permissions |
| "Email not sending" | Verify SMTP credentials in .env |

### Debug Mode

```bash
# Backend
LOG_LEVEL=debug node server.js

# Frontend
npm run dev -- --verbose
```

### Database Debug

```bash
# View SQLite database
sqlite3 data/bookme.db

# Check tables
.tables

# View schema
.schema bookings

# Query data
SELECT * FROM pages;
```

---

## 13. Feature Reference Matrix

### Landing Page Builder
- [x] Drag-and-drop section builder
- [x] 10+ section types (hero, features, pricing, testimonials, FAQ, CTA, contact, footer, video, logos)
- [x] Live preview (desktop/tablet/mobile)
- [x] Theme customization (colors, fonts, spacing, animations)
- [x] Custom CSS injection
- [x] 5 pre-built templates
- [x] Publish/unpublish toggle
- [x] SEO meta tag editor
- [x] Responsive design controls

### Booking System
- [x] Service management (duration, price, buffer time)
- [x] Staff management with schedules
- [x] Calendar view with time slots
- [x] Availability logic (conflict detection)
- [x] Booking statuses (pending, confirmed, cancelled, completed, no-show)
- [x] Customer self-service portal (view/cancel/reschedule)
- [x] Manage links (token-based)
- [x] Email notifications
- [x] Buffer time between bookings
- [x] Maximum bookings per slot
- [x] Advance booking limits

### Chat & WhatsApp
- [x] Live chat widget
- [x] Chat wizard (multi-step forms)
- [x] WhatsApp Cloud API integration
- [x] WA contacts management
- [x] WA templates
- [x] WA flows
- [x] QR code generation
- [x] Quick replies
- [x] Canned responses
- [x] Chat tags
- [x] Bot flows
- [x] Automated greetings
- [x] Offline messages

### Forms
- [x] Drag-and-drop form builder
- [x] 15+ field types
- [x] Conditional logic
- [x] Multi-step forms
- [x] File upload fields
- [x] Payment fields (Stripe)
- [x] Form templates
- [x] Submission management
- [x] Email notifications on submit

### CRM
- [x] Contact management
- [x] Lead scoring
- [x] Deal pipeline (Kanban)
- [x] Activity tracking
- [x] Tags and segments
- [x] Bulk import/export
- [x] Deduplication
- [x] Lead auto-assignment
- [x] Custom fields
- [x] Email integration
- [x] 360° contact view
- [x] Customer lifecycle value
- [x] Churn prediction

### Analytics
- [x] Page views
- [x] Booking conversions
- [x] Lead sources
- [x] Revenue tracking
- [x] Custom events
- [x] Cross-platform analytics
- [x] Real-time dashboard
- [x] Exportable reports

### Marketing
- [x] Email campaigns
- [x] Drip sequences
- [x] Newsletter management
- [x] Audience segments
- [x] Campaign analytics
- [x] Social media scheduling
- [x] Multi-platform posting

### Integrations
- [x] Slack notifications
- [x] Zapier webhooks
- [x] QuickBooks sync
- [x] Google Calendar sync
- [x] Microsoft Teams
- [x] SendGrid
- [x] Twilio SMS
- [x] Trello
- [x] Asana
- [x] Stripe payments
- [x] WhatsApp Cloud API
- [x] Firebase Push

### Admin Panel
- [x] Dashboard overview
- [x] User management
- [x] Role-based access (admin, manager, agent, viewer)
- [x] Admin roles manager
- [x] Audit logs
- [x] Activity log
- [x] System settings
- [x] Dark mode toggle
- [x] Team invitations
- [x] Export/Import
- [x] Maintenance mode
- [x] Backup management
- [x] Stripe customer portal

### Developer Features
- [x] Patch-based architecture
- [x] 50+ loadable modules
- [x] RESTful API
- [x] WebSocket support
- [x] Structured logging (pino)
- [x] Correlation IDs
- [x] Rate limiting
- [x] CORS configuration
- [x] Comprehensive audit trail
- [x] Auto-migration (CREATE TABLE IF NOT EXISTS)
- [x] Environment-based config
- [x] Zero-config deployment

---

## Quick Start

```bash
# Backend
cd backend
cp .env.example .env
npm install
npm start
# → http://localhost:3001

# Frontend (new terminal)
cd frontend
npm install
npm run dev
# → http://localhost:3000

# First login
Email: admin@bookme.local
Password: (shown in terminal on first run)
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Express.js 4.18 |
| Database | SQLite (better-sqlite3) |
| Auth | JWT + bcrypt |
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

---

*Last updated: v2.0 — 70+ features, 50+ patches, 300+ API routes*
