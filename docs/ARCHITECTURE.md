# BookMe Landing Platform — Architecture & Flow Diagrams

> Comprehensive visual reference for the entire system.

---

## 1. System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENTS                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │   Browser    │  │ Mobile App   │  │  Webhooks    │            │
│  │ (React SPA)  │  │   (future)   │  │  (external)  │            │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘            │
│         │                  │                  │                     │
│         │ HTTPS            │ HTTPS            │ HTTPS               │
└─────────┼──────────────────┼──────────────────┼─────────────────────┘
          │                  │                  │
          ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    EDGE / REVERSE PROXY                              │
│              (Nginx / Cloudflare / Caddy)                           │
│         SSL termination + Compression + Rate limiting                │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    NODE.JS APPLICATION                               │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                  EXPRESS MIDDLEWARE CHAIN                     │  │
│  │                                                                │  │
│  │  CORS → Helmet → RateLimiter → CorrelationID → Auth → Audit  │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                             │                                         │
│                             ▼                                         │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              ROUTE HANDLERS (300+ endpoints)                  │  │
│  │                                                                │  │
│  │  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌───────────┐ │  │
│  │  │  Auth      │ │  Pages     │ │  Bookings  │ │  CRM      │ │  │
│  │  │  Routes    │ │  Routes    │ │  Routes    │ │  Routes   │ │  │
│  │  └────────────┘ └────────────┘ └────────────┘ └───────────┘ │  │
│  │  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌───────────┐ │  │
│  │  │  Forms     │ │  WhatsApp  │ │  Webhooks  │ │  Reports  │ │  │
│  │  │  Routes    │ │  Routes    │ │  Routes    │ │  Routes   │ │  │
│  │  └────────────┘ └────────────┘ └────────────┘ └───────────┘ │  │
│  │  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌───────────┐ │  │
│  │  │  Settings  │ │  Notifications│ │ Workflows │ │   More... │ │  │
│  │  │  Routes    │ │  Routes    │ │  Routes    │ │           │ │  │
│  │  └────────────┘ └────────────┘ └────────────┘ └───────────┘ │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                             │                                         │
│                             ▼                                         │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              SERVICES (business logic)                         │  │
│  │                                                                │  │
│  │  • Email Service    • Push Service    • Backup Service        │  │
│  │  • WhatsApp Service • Stripe Service  • Backup Automation     │  │
│  │  • AI Service       • Webhook Service • Cron Jobs             │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                             │                                         │
└─────────────────────────────┼─────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    DATA PERSISTENCE                                  │
│                                                                       │
│  ┌──────────────────┐    ┌──────────────────┐    ┌───────────────┐ │
│  │   SQLite DB      │    │  File Uploads    │    │   Backups     │ │
│  │  (WAL mode)      │    │  (uploads/)      │    │   (backups/)  │ │
│  │                  │    │                  │    │               │ │
│  │  • pages         │    │  • images        │    │  • daily.sql  │ │
│  │  • bookings      │    │  • documents     │    │  • sha256     │ │
│  │  • contacts      │    │  • videos        │    │  • 7-day ret  │ │
│  │  • +250 tables   │    │                  │    │               │ │
│  └──────────────────┘    └──────────────────┘    └───────────────┘ │
│                                                                       │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    EXTERNAL SERVICES (optional)                      │
│                                                                       │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐   │
│  │  SMTP      │  │  Stripe    │  │  WhatsApp  │  │  Firebase  │   │
│  │  Email     │  │  Payments  │  │  Cloud     │  │  Push      │   │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘   │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐   │
│  │  Slack     │  │  SendGrid  │  │  Twilio    │  │  Google    │   │
│  │  Webhooks  │  │  Email     │  │  SMS       │  │  Calendar  │   │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. Request Lifecycle

```
Client (Browser)
    │
    │  HTTPS Request
    │  GET /api/bookings?page_id=abc123
    │  Headers: Authorization: Bearer eyJhbGc...
    │
    ▼
┌─────────────────────────────────────────────────────────────────┐
│  1. CORS MIDDLEWARE                                              │
│     → Check origin against allowlist                              │
│     → Add CORS headers if allowed                                 │
└─────────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────────┐
│  2. RATE LIMITER                                                 │
│     → Check IP/user against rate limits                          │
│     → Return 429 if exceeded                                      │
└─────────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────────┐
│  3. CORRELATION ID MIDDLEWARE                                    │
│     → Generate X-Correlation-ID (UUID) if missing                │
│     → Set on req object for logging                              │
└─────────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────────┐
│  4. AUTH MIDDLEWARE                                              │
│     → Extract Bearer token from Authorization header             │
│     → Verify JWT signature with JWT_SECRET                       │
│     → Check expiry (24h default)                                 │
│     → Set req.user = { id, email, role, ... }                    │
└─────────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────────┐
│  5. ROUTE HANDLER                                                │
│     → Get bookings for page_id = req.query.page_id               │
│     → Query SQLite database                                      │
│     → Return JSON response                                       │
└─────────────────────────────────────────────────────────────────┘
    │
    │  Query: SELECT * FROM bookings WHERE page_id = ? AND status != 'cancelled'
    │
    ▼
┌─────────────────────────────────────────────────────────────────┐
│  6. DATABASE                                                     │
│     → Return rows                                                │
└─────────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────────┐
│  7. JSON RESPONSE                                                │
│     → Return [{id, ...}, ...] with status 200                    │
└─────────────────────────────────────────────────────────────────┘
    │
    ▼
Client receives:
{
  "bookings": [...],
  "X-Correlation-ID": "abc-123-..."
}
```

---

## 3. Booking Flow

```
┌──────────────────────────────────────────────────────────────────┐
│                     BOOKING LIFECYCLE                              │
└──────────────────────────────────────────────────────────────────┘

VISITOR                          SYSTEM                            ADMIN
   │                                │                                │
   │  1. Visit landing page         │                                │
   ├───────────────────────────────>│                                │
   │                                │                                │
   │  2. View public booking form   │                                │
   │<───────────────────────────────┤                                │
   │                                │                                │
   │  3. Select service/staff       │                                │
   │  4. Select date/time           │                                │
   │  5. Enter contact info         │                                │
   │  6. Submit booking             │                                │
   ├───────────────────────────────>│                                │
   │                                │                                │
   │                          ┌─────▼─────┐                          │
   │                          │  Validate │                          │
   │                          │  • slot   │                          │
   │                          │  • hours  │                          │
   │                          │  • buffer │                          │
   │                          └─────┬─────┘                          │
   │                                │                                │
   │                          ┌─────▼─────┐                          │
   │                          │   Save    │                          │
   │                          │ to DB    │                          │
   │                          └─────┬─────┘                          │
   │                                │                                │
   │                          ┌─────▼─────┐                          │
   │                          │ Generate  │                          │
   │                          │  tokens   │                          │
   │                          │ manage_token│                       │
   │                          │ reschedule_token│                   │
   │                          └─────┬─────┘                          │
   │                                │                                │
   │                          ┌─────▼─────────────────┐             │
   │                          │ Send Email            │             │
   │                          │ • confirmation       │             │
   │                          │ • manage link         │             │
   │                          │ • calendar (.ics)     │             │
   │                          └─────┬─────────────────┘             │
   │                                │                                │
   │  7. Confirmation email         │                                │
   │<───────────────────────────────┤                                │
   │                                │                                │
   │                                │    8. Admin notification       │
   │                                ├───────────────────────────────>│
   │                                │                                │
   │                                │    9. Admin confirms           │
   │                                │<───────────────────────────────┤
   │                                │                                │
   │ 10. Confirmation email          │                                │
   │<───────────────────────────────┤                                │
   │                                │                                │
   │ 11. Customer arrives            │                                │
   │     (or clicks manage link)     │                                │
   │                                │                                │
   │ 12. View/Reschedule/Cancel      │                                │
   ├───────────────────────────────>│                                │
   │                                │                                │
   │ 13. Email updated               │                                │
   │<───────────────────────────────┤                                │
   │                                │                                │
   │                                │    14. Admin marks complete    │
   │                                │<───────────────────────────────┤
   │                                │                                │
   │                                │    15. Booking archived        │
   │                                │                                │
```

---

## 4. WhatsApp Integration Flow

```
┌────────────────────────────────────────────────────────────────────┐
│              WHATSAPP CLOUD API INTEGRATION                          │
└────────────────────────────────────────────────────────────────────┘

CUSTOMER                  BOOKME                    META CLOUD API
   │                        │                            │
   │  1. Send message        │                            │
   │     to WhatsApp         │                            │
   ├───────────────────────>│                            │
   │  (wa.me/1234567890)     │                            │
   │                        │                            │
   │                        │  2. Webhook: incoming msg  │
   │                        │<───────────────────────────┤
   │                        │                            │
   │                  ┌─────▼─────┐                      │
   │                  │  Verify   │                      │
   │                  │  webhook  │                      │
   │                  │  signature│                      │
   │                  └─────┬─────┘                      │
   │                        │                            │
   │                  ┌─────▼─────┐                      │
   │                  │  Save to  │                      │
   │                  │ chat table│                      │
   │                  └─────┬─────┘                      │
   │                        │                            │
   │                  ┌─────▼─────┐                      │
   │                  │  Trigger  │                      │
   │                  │  • bot    │                      │
   │                  │  • routing│                      │
   │                  │  • notif  │                      │
   │                  └─────┬─────┘                      │
   │                        │                            │
   │                        │  3. Send response          │
   │                        ├───────────────────────────>│
   │                        │                            │
   │  4. Receive reply      │                            │
   │<───────────────────────┼────────────────────────────┤
   │                        │                            │
```

---

## 5. Patch Loading Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                     SERVER STARTUP                                   │
└────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  1. LOAD CORE SCHEMA                                               │
│     • admins, settings, templates, pages, sections                 │
│     • services, staff, bookings, contacts                          │
│     • audit_log, notifications, password_reset_tokens              │
└────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  2. LOAD EXPLICIT PATCHES (lines 543-680 in server.js)             │
│     • crm-suite, crm-enhancements, crm-ultimate, crm-360          │
│     • integrations-hub, ai-features, notification-engine          │
│     • workflows, enhancement-layer, form-wizard                   │
│     • enhanced-meetings, staff-management, invoice-system         │
│     • survey-feedback, ab-testing, notification-preferences       │
│     • client-portal, microsoft-365-integration                    │
│     • public-endpoints, team-invitations, maintenance-mode        │
│     • campaigns, stripe-portal, backup-management                 │
│     • integrations-api                                             │
└────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  3. AUTO-LOAD REMAINING PATCHES (priority order)                   │
│     • crm-system, crm-customization, sales-marketing               │
│     • inventory-warehouse, pos-system, payment-integration         │
│     • shipment-logistics, pharma-domain, industry-templates        │
│     • social-media-integration, social-media-advanced              │
│     • seo-suite, analytics-advanced, omnichannel-communication     │
│     • cloud-storage, workflow-engine, whatsapp-enhancements        │
│     • deployment-infrastructure, mobile-api, public-api            │
│     • compliance-suite, security-hardening, security-enhancements  │
│     • i18n-pwa, advanced-search, video-conferencing               │
│     • webhook-retry-engine, reporting-export, api-integrations     │
│     • + remaining patches from /patches directory                  │
└────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  4. SEED DEFAULTS                                                   │
│     • Default admin user (if none exists)                         │
│     • Critical tables for new features                            │
│     • Default settings (site_name, primary_color, etc.)            │
│     • Page templates (5 pre-built templates)                      │
└────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  5. START HTTP SERVER                                              │
│     → app.listen(PORT)                                            │
│     → Console log: "[patches] Loaded N patches total"              │
└────────────────────────────────────────────────────────────────────┘
```

---

## 6. Authentication Flow

```
┌────────────────────────────────────────────────────────────────────┐
│                  AUTHENTICATION FLOW                                │
└────────────────────────────────────────────────────────────────────┘

USER                              SERVER                          DB
  │                                 │                              │
  │  POST /api/auth/login           │                              │
  │  { email, password }            │                              │
  ├────────────────────────────────>│                              │
  │                                 │                              │
  │                                 │  SELECT * FROM admins        │
  │                                 │  WHERE email = ?             │
  │                                 ├─────────────────────────────>│
  │                                 │                              │
  │                                 │  Return user row             │
  │                                 │<─────────────────────────────┤
  │                                 │                              │
  │                                 │  bcrypt.compare(             │
  │                                 │    password,                 │
  │                                 │    user.password             │
  │                                 │  )                           │
  │                                 │                              │
  │                                 │  ✓ Password valid            │
  │                                 │                              │
  │                                 │  jwt.sign(                   │
  │                                 │    { id, email, role },      │
  │                                 │    JWT_SECRET,               │
  │                                 │    { expiresIn: '24h' }      │
  │                                 │  )                           │
  │                                 │                              │
  │  200 OK                         │                              │
  │  { token, admin }               │                              │
  │<────────────────────────────────┤                              │
  │                                 │                              │
  │  Store token in                 │                              │
  │  localStorage                   │                              │
  │                                 │                              │
  │  GET /api/pages                 │                              │
  │  Authorization: Bearer <token>  │                              │
  ├────────────────────────────────>│                              │
  │                                 │                              │
  │                                 │  jwt.verify(                │
  │                                 │    token,                    │
  │                                 │    JWT_SECRET                │
  │                                 │  )                           │
  │                                 │                              │
  │                                 │  ✓ Token valid               │
  │                                 │                              │
  │                                 │  req.user = decoded          │
  │                                 │                              │
  │                                 │  SELECT * FROM pages         │
  │                                 │  WHERE owner_id = req.user.id│
  │                                 ├─────────────────────────────>│
  │                                 │                              │
  │                                 │  Return pages                │
  │                                 │<─────────────────────────────┤
  │                                 │                              │
  │  200 OK                         │                              │
  │  { pages: [...] }               │                              │
  │<────────────────────────────────┤                              │
```

---

## 7. Database Schema Relationships

```
┌────────────────────────────────────────────────────────────────────┐
│                  CORE ENTITY RELATIONSHIPS                          │
└────────────────────────────────────────────────────────────────────┘

admins (1) ──────────< (M) pages
   │                         │
   │                         │ (1)
   │                         ▼
   │                     sections (M)
   │                         │
   │                         │ (1)
   │                         ▼
   │                     bookings (M)
   │                         │
   │                         │ (1)
   │                         ▼
   │                     services (M)
   │                         │
   │                         │ (M)
   │                         ▼
   │                     staff (M)
   │                         │
   │                         │ (1)
   │                         ▼
   │                     time_off (M)
   │
   ├──────────────────< (M) contacts
   │                         │
   │                         │ (1)
   │                         ▼
   │                     activities (M)
   │                         │
   │                         │ (1)
   │                         ▼
   │                     deals (M)
   │
   ├──────────────────< (M) notifications
   │
   ├──────────────────< (M) audit_log
   │
   └──────────────────< (M) settings

External relationships:
   pages (1) ──────────< (M) bookings (visitor)
   pages (1) ──────────< (M) contacts
   bookings (1) ────────< (M) payments
   contacts (1) ────────< (M) deals
   contacts (1) ────────< (M) bookings
```

---

## 8. Webhook Delivery System

```
┌────────────────────────────────────────────────────────────────────┐
│                  WEBHOOK DELIVERY FLOW                              │
└────────────────────────────────────────────────────────────────────┘

EVENT TRIGGER                          WEBHOOK ENGINE              EXTERNAL
   │                                       │                          │
   │  Booking created                      │                          │
   ├──────────────────────────────────────>│                          │
   │                                       │                          │
   │                                  ┌────▼────┐                     │
   │                                  │  Look up│                     │
   │                                  │ matching│                     │
   │                                  │webhooks │                     │
   │                                  └────┬────┘                     │
   │                                       │                          │
   │                                  ┌────▼────┐                     │
   │                                  │ Generate│                     │
   │                                  │payload +│                     │
   │                                  │signature│                     │
   │                                  └────┬────┘                     │
   │                                       │                          │
   │                                       │  POST /webhook-endpoint  │
   │                                       ├─────────────────────────>│
   │                                       │  X-BookMe-Signature: ... │
   │                                       │                          │
   │                                       │       200 OK             │
   │                                       │<─────────────────────────┤
   │                                       │                          │
   │                                  ┌────▼────┐                     │
   │                                  │  Log    │                     │
   │                                  │ delivery│                     │
   │                                  │ status  │                     │
   │                                  └─────────┘                     │
   │                                                                  │
   │  (If failed)                                                      │
   │                                  ┌────▼────┐                     │
   │                                  │  Retry  │                     │
   │                                  │  with   │                     │
   │                                  │  backoff│                     │
   │                                  └─────────┘                     │
```

---

## 9. Real-time Architecture (WebSocket)

```
┌────────────────────────────────────────────────────────────────────┐
│                  WEBSOCKET ARCHITECTURE                             │
└────────────────────────────────────────────────────────────────────┘

BROWSER (Admin)            EXPRESS SERVER              DB / Services
   │                             │                            │
   │  ws://localhost:3001/ws     │                            │
   │  (after login)              │                            │
   ├────────────────────────────>│                            │
   │                             │                            │
   │                        ┌────▼────┐                       │
   │                        │  Auth   │                       │
   │                        │  JWT    │                       │
   │                        └────┬────┘                       │
   │                             │                            │
   │                        ┌────▼────┐                       │
   │                        │ Add to  │                       │
   │                        │wsClients│                       │
   │                        └────┬────┘                       │
   │                             │                            │
   │<─ ws connection open ──────┤                            │
   │                             │                            │
   │                             │  (Event occurs:           │
   │                             │   new booking)             │
   │                             │<───────────────────────────┤
   │                             │                            │
   │                        ┌────▼────┐                       │
   │                        │  Send   │                       │
   │                        │  to all │                       │
   │                        │ connected│                      │
   │                        │  admin  │                       │
   │                        │ sockets │                       │
   │                        └────┬────┘                       │
   │                             │                            │
   │  ws message:                │                            │
   │  { type: 'booking_created',│                            │
   │    data: {...} }            │                            │
   │<────────────────────────────┤                            │
   │                             │                            │
   │  React updates UI           │                            │
   │  (no refresh needed)        │                            │
   │                             │                            │
```

---

## 10. Deployment Architecture

### Production (VPS/Cloud)

```
┌────────────────────────────────────────────────────────────────────┐
│                          PRODUCTION SETUP                           │
└────────────────────────────────────────────────────────────────────┘

DOMAIN (yourdomain.com)
    │
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  CLOUDFLARE (optional)                                              │
│  • DDoS protection                                                  │
│  • CDN caching                                                      │
│  • SSL/TLS termination                                              │
└────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  NGINX (reverse proxy)                                              │
│  • SSL termination (Let's Encrypt)                                  │
│  • Gzip compression                                                 │
│  • Static file serving (frontend/dist/)                             │
│  • Proxy /api/* → localhost:3001                                    │
└────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  PM2 (process manager)                                              │
│  • Auto-restart on crash                                            │
│  • Log management                                                   │
│  • Memory monitoring                                                │
│  • Cluster mode (optional)                                          │
│                                                                     │
│  pm2 start server.js --name bookme                                  │
│  pm2 startup systemd                                                │
│  pm2 save                                                           │
└────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  NODE.JS APPLICATION                                                │
│  • Listening on port 3001                                          │
│  • Auto-loads 50+ patches on startup                               │
│  • Daily backups at 2 AM (cron)                                    │
└────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌────────────────────────────────────────────────────────────────────┐
│  DATA DIRECTORY                                                     │
│  • /var/www/bookme/data/bookme.db (SQLite)                          │
│  • /var/www/bookme/uploads/                                         │
│  • /var/www/bookme/backups/ (7-day retention)                       │
└────────────────────────────────────────────────────────────────────┘
```

### Docker Setup

```
┌────────────────────────────────────────────────────────────────────┐
│                      DOCKER COMPOSE                                 │
└────────────────────────────────────────────────────────────────────┘

services:
  app:
    build: ./backend
    ports: ["3001:3001"]
    volumes:
      - ./data:/app/data
      - ./uploads:/app/uploads
      - ./backups:/app/backups
    environment:
      - JWT_SECRET=${JWT_SECRET}
      - SMTP_HOST=${SMTP_HOST}
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/api/health"]
      interval: 30s
      retries: 3
```

---

## 11. Email Communication Flow

```
┌────────────────────────────────────────────────────────────────────┐
│                  EMAIL NOTIFICATION SYSTEM                          │
└────────────────────────────────────────────────────────────────────┘

EVENT TRIGGER                  EMAIL SERVICE              SMTP / SENDGRID
   │                              │                            │
   │  Booking created             │                            │
   ├─────────────────────────────>│                            │
   │                              │                            │
   │                         ┌────▼────┐                       │
   │                         │  Build  │                       │
   │                         │ template│                       │
   │                         └────┬────┘                       │
   │                              │                            │
   │                         ┌────▼────┐                       │
   │                         │Generate │                       │
   │                         │.ics file│                       │
   │                         └────┬────┘                       │
   │                              │                            │
   │                         ┌────▼────┐                       │
   │                         │ Send via│                       │
   │                         │nodemailer                     │
   │                         └────┬────┘                       │
   │                              │                            │
   │                              │  SMTP                      │
   │                              ├───────────────────────────>│
   │                              │                            │
   │                              │       250 OK               │
   │                              │<───────────────────────────┤
   │                              │                            │
   │                              │  Delivery confirmed        │
   │                              │                            │
```

### Email Types

| Event | Template | Variables |
|-------|----------|-----------|
| Booking confirmation | booking_confirmed | service, date, time, manage_link |
| Booking reminder (24h) | booking_reminder_24h | service, date, time |
| Booking cancelled | booking_cancelled | service, date, time |
| Booking rescheduled | booking_rescheduled | service, new_date, new_time |
| Team invite | team_invite | email, role, accept_link |
| Password reset | password_reset | reset_link |
| Email verification | email_verify | verify_link |
| Campaign | campaign | subject, body |

---

## 12. Backup & Recovery Flow

```
┌────────────────────────────────────────────────────────────────────┐
│                  BACKUP AUTOMATION FLOW                             │
└────────────────────────────────────────────────────────────────────┘

DAILY 2 AM (cron)                  BACKUP SERVICE                 FILESYSTEM
    │                                  │                              │
    ├─────────────────────────────────>│                              │
    │                                  │                              │
    │                             ┌────▼────┐                         │
    │                             │Check WAL│                         │
    │                             │ & flush │                         │
    │                             └────┬────┘                         │
    │                                  │                              │
    │                             ┌────▼────┐                         │
    │                             │Copy DB  │                         │
    │                             │ to file │                         │
    │                             └────┬────┘                         │
    │                                  │                              │
    │                             ┌────▼────┐                         │
    │                             │Generate │                         │
    │                             │SHA-256  │                         │
    │                             └────┬────┘                         │
    │                                  │                              │
    │                             ┌────▼────┐                         │
    │                             │Save to  │                         │
    │                             │backups/ │                         │
    │                             └────┬────┘                         │
    │                                  │                              │
    │                             ┌────▼────┐                         │
    │                             │Cleanup │                         │
    │                             │ old    │                         │
    │                             │(>7 days)│                        │
    │                             └─────────┘                         │
```

### Restore Process

```
Admin clicks "Restore"
    │
    ▼
Verify SHA-256 of backup file
    │
    ├─── Match → Copy file to data/bookme.db
    │                │
    │                ▼
    │            Restart server
    │
    └─── Mismatch → Show error
```

---

## 13. Patch Lifecycle

```
┌────────────────────────────────────────────────────────────────────┐
│              CREATING A NEW PATCH MODULE                            │
└────────────────────────────────────────────────────────────────────┘

1. CREATE FILE
   backend/patches/my-feature.js
       │
       ▼
2. WRITE SCHEMA
   module.exports.schema = `CREATE TABLE...`
       │
       ▼
3. WRITE SEED
   module.exports.seed = function(db) { ... }
       │
       ▼
4. WRITE ROUTES
   module.exports = function(app, db, auth, audit, uuidv4) {
     app.get('/api/my-feature', auth, handler);
   }
       │
       ▼
5. CREATE FRONTEND COMPONENT
   frontend/src/components-my-feature.jsx
       │
       ▼
6. ADD ROUTE TO APP.jsx
   <Route path="my-feature" element={...} />
       │
       ▼
7. ADD NAV ITEM (optional)
   { path: '/my-feature', label: 'My Feature', icon: '⭐' }
       │
       ▼
8. RESTART SERVER
   Auto-loader picks up the new patch
       │
       ▼
9. DATABASE MIGRATED
   CREATE TABLE IF NOT EXISTS runs on startup
       │
       ▼
10. FRONTEND ACCESSIBLE
   Navigate to /my-feature in admin panel
```

---

## 14. Security Layers

```
┌────────────────────────────────────────────────────────────────────┐
│                  SECURITY DEFENSE-IN-DEPTH                          │
└────────────────────────────────────────────────────────────────────┘

INCOMING REQUEST
       │
       ▼
┌─────────────────┐
│ 1. CORS Check   │ → Block disallowed origins
└────────┬────────┘
         ▼
┌─────────────────┐
│ 2. Rate Limit   │ → Block excessive requests
└────────┬────────┘
         ▼
┌─────────────────┐
│ 3. Correlation  │ → Tag request for tracing
│    ID           │
└────────┬────────┘
         ▼
┌─────────────────┐
│ 4. JWT Verify   │ → Reject invalid/expired tokens
└────────┬────────┘
         ▼
┌─────────────────┐
│ 5. Role Check   │ → Enforce role-based access
└────────┬────────┘
         ▼
┌─────────────────┐
│ 6. Input Valid. │ → Validate request body/query
└────────┬────────┘
         ▼
┌─────────────────┐
│ 7. SQL Prepared │ → Prevent SQL injection
│    Statements   │
└────────┬────────┘
         ▼
┌─────────────────┐
│ 8. Audit Log    │ → Record sensitive actions
└────────┬────────┘
         ▼
┌─────────────────┐
│ 9. Response     │ → Sanitize sensitive data
│    Sanitization │
└─────────────────┘
```

---

## 15. Multi-tenancy Model (Future)

```
┌────────────────────────────────────────────────────────────────────┐
│              MULTI-TENANT ARCHITECTURE (FUTURE)                     │
└────────────────────────────────────────────────────────────────────┘

TENANT 1 (bookme.com)
   │
   ├── admins (filtered by tenant_id)
   ├── pages (filtered by tenant_id)
   ├── bookings (filtered by tenant_id)
   └── settings (filtered by tenant_id)

TENANT 2 (acme.bookme.com)
   │
   ├── admins (different tenant_id)
   ├── pages (different tenant_id)
   ├── bookings (different tenant_id)
   └── settings (different tenant_id)

Current implementation: SINGLE-TENANT
Each deployment = one organization
For multi-tenant, add `tenant_id` column to all tables.
```

---

*For complete API documentation, see [API.md](API.md).*
*For deployment guide, see [DEPLOYMENT.md](DEPLOYMENT.md).*
