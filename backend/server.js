// ============================================================
//  BOOKME-LANDING BACKEND  (v2.0)
//  Zero-dependency setup wizard + Express API + SQLite + WS
//  Deploys on: Shared hosting (cPanel), Cloud (VPS), Any Node host
// ============================================================

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express    = require('express');
const http       = require('http');
const cors       = require('cors');
const bcrypt     = require('bcryptjs');
const jwt        = require('jsonwebtoken');
const multer     = require('multer');
const { v4: uuidv4 } = require('uuid');
const crypto     = require('crypto');
const nodemailer = require('nodemailer');
const axios      = require('axios');
const QRCode     = require('qrcode');
const Database   = require('better-sqlite3');
const WebSocket  = require('ws');

// ── Paths ────────────────────────────────────────────────────
const APP_DIR  = __dirname;
const DATA_DIR = path.join(APP_DIR, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
[ DATA_DIR, UPLOAD_DIR ].forEach(d => !fs.existsSync(d) && fs.mkdirSync(d, { recursive: true }));

// ── App Init ─────────────────────────────────────────────────
const app  = express();
const server = http.createServer(app);
const wss  = new WebSocket.Server({ server, path: '/ws' });
const PORT = process.env.PORT || 3001;
if (!process.env.JWT_SECRET) {
  console.error('ERROR: JWT_SECRET environment variable is required. Set it in .env file.');
  process.exit(1);
}
const JWT_SECRET = process.env.JWT_SECRET;

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (process.env.NODE_ENV !== 'production') return cb(null, true);
    const allowed = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    if (allowed.length === 0 || allowed.includes(origin)) return cb(null, true);
    cb(new Error('CORS not allowed'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  maxAge: 86400,
}));
app.use(express.json({ limit: '50mb' }));
app.use((req, res, next) => {
  if (req.path === '/uploads/' || req.path.startsWith('/uploads/')) {
    const path = req.path.toLowerCase();
    const dangerous = /\.(php|exe|sh|bat|cmd|js|html|svg|htm)$/.exec(path);
    if (dangerous) return res.status(403).json({ error: 'Forbidden file type' });
  }
  next();
});
// Note: express.raw removed — was parsing all requests as raw Buffer
app.use('/uploads', express.static(UPLOAD_DIR));

// ── Security Headers (all responses) ──────────────────────────
const securityMiddleware = require('./middlewares/security');
app.use(securityMiddleware.securityHeaders);

// ── Correlation IDs ───────────────────────────────────────────
const { correlationId, requestTracing } = require('./middlewares/correlation');
app.use(correlationId);

// ── Structured Logging ────────────────────────────────────────
const { requestLogger } = require('./middlewares/logging');
app.use(requestLogger);

// ── Rate Limiting ────────────────────────────────────────────
const { rateLimit, defaultLimiter, authLimiter } = require('./middlewares/rateLimit');
app.use(defaultLimiter);

// Per-user rate limiting (requires auth, applied in routes)
const { userRateLimiter, strictUserLimiter } = require('./middlewares/userRateLimit');

// CSRF for mutating requests
const { csrf } = require('./middlewares/csrf');
app.use(csrf);

// ── Storage (multer) ─────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename:    (req, file, cb) => cb(null, `${Date.now()}_${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ── Database ─────────────────────────────────────────────────
const db = new Database(path.join(DATA_DIR, 'bookme.db'));

// Enable WAL mode for concurrent reads
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

// Rate limit tracking table
try {
  db.exec(`CREATE TABLE IF NOT EXISTS rate_limit_entries (
    key TEXT PRIMARY KEY, count INTEGER DEFAULT 0, reset_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);
} catch(e) { /* non-critical */ }

// ── Schema ───────────────────────────────────────────────────
const SCHEMA = `
-- Admin users
CREATE TABLE IF NOT EXISTS admins (
  id          TEXT PRIMARY KEY,
  email       TEXT UNIQUE NOT NULL,
  password    TEXT NOT NULL,
  name        TEXT,
  role        TEXT DEFAULT 'admin',
  created_at  TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ip_blocks (
  id            TEXT PRIMARY KEY,
  ip_address    TEXT NOT NULL,
  reason        TEXT DEFAULT '',
  permanent     INTEGER DEFAULT 0,
  blocked_until TEXT,
  blocked_by    TEXT DEFAULT 'system',
  created_at    TEXT DEFAULT (datetime('now'))
);

-- Landing pages
CREATE TABLE IF NOT EXISTS pages (
  id            TEXT PRIMARY KEY,
  slug          TEXT UNIQUE NOT NULL,
  title         TEXT DEFAULT 'Welcome',
  domain        TEXT,
  is_published  INTEGER DEFAULT 0,
  settings      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

-- Page sections (hero, features, testimonials, footer, etc.)
CREATE TABLE IF NOT EXISTS sections (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  type        TEXT NOT NULL,
  sort_order  INTEGER DEFAULT 0,
  content     TEXT DEFAULT '{}',
  styles      TEXT DEFAULT '{}',
  visible     INTEGER DEFAULT 1,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Contact / booking form submissions
CREATE TABLE IF NOT EXISTS submissions (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  form_type   TEXT DEFAULT 'contact',
  data        TEXT DEFAULT '{}',
  status      TEXT DEFAULT 'new',
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Booking calendar
CREATE TABLE IF NOT EXISTS bookings (
  id            TEXT PRIMARY KEY,
  page_id       TEXT NOT NULL,
  service_id    TEXT,
  visitor_name  TEXT,
  visitor_email TEXT,
  visitor_phone TEXT,
  date          TEXT NOT NULL,
  time_slot     TEXT NOT NULL,
  duration_min  INTEGER DEFAULT 30,
  status        TEXT DEFAULT 'confirmed',
  notes         TEXT,
  meet_link     TEXT,
  reminder_sent INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Services offered
CREATE TABLE IF NOT EXISTS services (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  description TEXT,
  duration_min INTEGER DEFAULT 30,
  price       REAL DEFAULT 0,
  color       TEXT DEFAULT '#3b82f6',
  sort_order  INTEGER DEFAULT 0,
  active      INTEGER DEFAULT 1,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Availability (which days & time slots)
CREATE TABLE IF NOT EXISTS availability (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  day_of_week INTEGER NOT NULL,
  start_time  TEXT NOT NULL,
  end_time    TEXT NOT NULL,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Blackout dates
CREATE TABLE IF NOT EXISTS blackouts (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  date        TEXT NOT NULL,
  reason      TEXT,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Chat conversations
CREATE TABLE IF NOT EXISTS chats (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  visitor_id  TEXT,
  visitor_name TEXT,
  visitor_email TEXT,
  status      TEXT DEFAULT 'active',
  assigned_to TEXT,
  created_at  TEXT DEFAULT (datetime('now')),
  closed_at   TEXT,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id          TEXT PRIMARY KEY,
  chat_id     TEXT NOT NULL,
  sender_type TEXT NOT NULL,
  sender_name TEXT,
  message     TEXT,
  attachment  TEXT,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

-- WhatsApp integration
CREATE TABLE IF NOT EXISTS whatsapp_accounts (
  id            TEXT PRIMARY KEY,
  page_id       TEXT NOT NULL,
  phone_number  TEXT,
  api_key       TEXT,
  api_secret    TEXT,
  webhook_url   TEXT,
  provider      TEXT DEFAULT 'twilio',
  active        INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Email notifications
CREATE TABLE IF NOT EXISTS notifications (
  id          TEXT PRIMARY KEY,
  page_id     TEXT,
  type        TEXT,
  event       TEXT,
  channel     TEXT,
  template    TEXT,
  enabled     INTEGER DEFAULT 1,
  trigger_before_min INTEGER DEFAULT 60
);

-- Chat widget settings per page
CREATE TABLE IF NOT EXISTS widget_settings (
  id          TEXT PRIMARY KEY,
  page_id     TEXT UNIQUE NOT NULL,
  color       TEXT DEFAULT '#3b82f6',
  position    TEXT DEFAULT 'bottom-right',
  greeting    TEXT DEFAULT 'Hi! How can we help you?',
  auto_open   INTEGER DEFAULT 0,
  collect_name INTEGER DEFAULT 1,
  collect_email INTEGER DEFAULT 0,
  collect_phone INTEGER DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Audit log
CREATE TABLE IF NOT EXISTS audit_log (
  id          TEXT PRIMARY KEY,
  admin_id    TEXT,
  action      TEXT,
  details     TEXT,
  ip_address  TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Site-wide settings (key-value)
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT
);

-- Pre-built page templates
CREATE TABLE IF NOT EXISTS templates (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  category    TEXT DEFAULT 'business',
  thumbnail   TEXT,
  preview_url TEXT,
  content     TEXT DEFAULT '{}',
  sections    TEXT DEFAULT '[]',
  theme       TEXT DEFAULT '{}',
  animations  TEXT DEFAULT '{}',
  is_premium  INTEGER DEFAULT 0,
  download_count INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Custom themes per page
CREATE TABLE IF NOT EXISTS page_themes (
  id          TEXT PRIMARY KEY,
  page_id     TEXT UNIQUE NOT NULL,
  name        TEXT,
  primary_color TEXT DEFAULT '#3b82f6',
  secondary_color TEXT DEFAULT '#1e40af',
  accent_color TEXT DEFAULT '#f59e0b',
  background_color TEXT DEFAULT '#ffffff',
  text_color TEXT DEFAULT '#1a1a1a',
  heading_font TEXT DEFAULT 'Inter',
  body_font TEXT DEFAULT 'Inter',
  heading_weight INTEGER DEFAULT 700,
  body_weight INTEGER DEFAULT 400,
  border_radius INTEGER DEFAULT 8,
  button_style TEXT DEFAULT 'rounded',
  font_size_base INTEGER DEFAULT 16,
  custom_css TEXT DEFAULT '',
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Animation config per section
CREATE TABLE IF NOT EXISTS section_animations (
  id          TEXT PRIMARY KEY,
  section_id  TEXT UNIQUE NOT NULL,
  enter_animation TEXT DEFAULT 'fadeIn',
  exit_animation TEXT DEFAULT 'fadeOut',
  duration_ms INTEGER DEFAULT 600,
  delay_ms INTEGER DEFAULT 0,
  easing TEXT DEFAULT 'ease-out',
  trigger TEXT DEFAULT 'scroll',
  repeat INTEGER DEFAULT 0,
  FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE
);

-- Media library (centralized asset storage)
CREATE TABLE IF NOT EXISTS media (
  id          TEXT PRIMARY KEY,
  page_id     TEXT,
  filename    TEXT NOT NULL,
  original_name TEXT,
  mime_type   TEXT,
  size_bytes  INTEGER,
  url         TEXT,
  category    TEXT DEFAULT 'general',
  tags        TEXT DEFAULT '[]',
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Counter/statistics sections
CREATE TABLE IF NOT EXISTS counters (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  icon        TEXT DEFAULT '📊',
  label       TEXT,
  value       TEXT DEFAULT '0',
  suffix      TEXT DEFAULT '',
  prefix      TEXT DEFAULT '',
  color       TEXT DEFAULT '#3b82f6',
  sort_order  INTEGER DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- FAQ sections
CREATE TABLE IF NOT EXISTS faqs (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  question    TEXT NOT NULL,
  answer      TEXT NOT NULL,
  sort_order  INTEGER DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Pricing table sections
CREATE TABLE IF NOT EXISTS pricing_plans (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  price       REAL DEFAULT 0,
  currency    TEXT DEFAULT '$',
  period      TEXT DEFAULT '/mo',
  description TEXT,
  features    TEXT DEFAULT '[]',
  cta_text    TEXT DEFAULT 'Get Started',
  cta_link    TEXT DEFAULT '#',
  highlighted INTEGER DEFAULT 0,
  color       TEXT DEFAULT '#3b82f6',
  sort_order  INTEGER DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Image gallery
CREATE TABLE IF NOT EXISTS galleries (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  image_url   TEXT NOT NULL,
  caption     TEXT,
  alt_text    TEXT,
  sort_order  INTEGER DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Enhanced testimonials
CREATE TABLE IF NOT EXISTS testimonials (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  quote       TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_role TEXT,
  author_company TEXT,
  author_photo TEXT,
  rating      INTEGER DEFAULT 5,
  sort_order  INTEGER DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Team members
CREATE TABLE IF NOT EXISTS team_members (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  role        TEXT,
  bio         TEXT,
  photo_url   TEXT,
  email       TEXT,
  social_links TEXT DEFAULT '{}',
  sort_order  INTEGER DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- SEO settings per page
CREATE TABLE IF NOT EXISTS seo_settings (
  id          TEXT PRIMARY KEY,
  page_id     TEXT UNIQUE NOT NULL,
  meta_title  TEXT,
  meta_description TEXT,
  meta_keywords TEXT,
  og_image    TEXT,
  canonical_url TEXT,
  robots_txt  TEXT DEFAULT 'index,follow',
  schema_markup TEXT DEFAULT '',
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Custom code (CSS/JS) per page
CREATE TABLE IF NOT EXISTS custom_code (
  id          TEXT PRIMARY KEY,
  page_id     TEXT UNIQUE NOT NULL,
  custom_css  TEXT DEFAULT '',
  custom_js   TEXT DEFAULT '',
  header_code TEXT DEFAULT '',
  footer_code TEXT DEFAULT '',
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Form builder fields
CREATE TABLE IF NOT EXISTS form_fields (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  label       TEXT NOT NULL,
  field_type  TEXT DEFAULT 'text',
  placeholder TEXT,
  required    INTEGER DEFAULT 0,
  options     TEXT DEFAULT '[]',
  sort_order  INTEGER DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Popup/modal announcements
CREATE TABLE IF NOT EXISTS popups (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  title       TEXT,
  content     TEXT,
  image_url   TEXT,
  cta_text    TEXT DEFAULT 'Close',
  cta_link    TEXT DEFAULT '#',
  trigger_type TEXT DEFAULT 'time',
  trigger_value INTEGER DEFAULT 5,
  trigger_unit TEXT DEFAULT 'seconds',
  show_once   INTEGER DEFAULT 0,
  active      INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Video sections
CREATE TABLE IF NOT EXISTS video_sections (
  id          TEXT PRIMARY KEY,
  section_id  TEXT UNIQUE NOT NULL,
  video_url   TEXT,
  video_type  TEXT DEFAULT 'youtube',
  autoplay    INTEGER DEFAULT 0,
  muted       INTEGER DEFAULT 1,
  controls    INTEGER DEFAULT 1,
  loop        INTEGER DEFAULT 0,
  poster_url  TEXT,
  overlay_color TEXT DEFAULT '#000000',
  overlay_opacity REAL DEFAULT 0.4,
  FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE
);

-- Countdown sections
CREATE TABLE IF NOT EXISTS countdown_sections (
  id          TEXT PRIMARY KEY,
  section_id  TEXT UNIQUE NOT NULL,
  target_date TEXT NOT NULL,
  title       TEXT DEFAULT 'Countdown',
  subtitle    TEXT DEFAULT '',
  show_days   INTEGER DEFAULT 1,
  show_hours  INTEGER DEFAULT 1,
  show_minutes INTEGER DEFAULT 1,
  show_seconds INTEGER DEFAULT 1,
  ended_message TEXT DEFAULT 'It''s here!',
  color       TEXT DEFAULT '#3b82f6',
  FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE
);
`;

// Active WebSocket connections map
const wsClients = new Map();

db.exec(SCHEMA);

// ── Load CRM Suite Patch ───────────────────────────────────────
const crmPatch = require('./patches/crm-suite.js');
db.exec(crmPatch.schema);
crmPatch.seed(db).catch(() => {});

// Load CRM enhancement routes
const crmEnhancements = require('./patches/crm-enhancements.js');
if (crmEnhancements.init) {
  crmEnhancements.init(app, db, auth, (adminId, action, entity, details) => {
    // audit log hook
  }, uuidv4);
}

// Load CRM ultimate (Blog, Gallery, Products, Marketing, UI Customization)
const crmUltimate = require('./patches/crm-ultimate.js');
db.exec(crmUltimate.schema);
crmUltimate.seed(db);
crmUltimate.init(app, db, auth, (adminId, action, entity, details) => {}, uuidv4);

// Load CRM 360 Engine (Unified CRM with dedup, 360 view, scoring, CLV, churn)
const crm360 = require('./patches/crm-360-engine.js');
db.exec(crm360.schema);
crm360.seed(db);
crm360.init(app, db, auth, (adminId, action, entity, details) => {}, uuidv4);

// Load ultimate enhancement layer
const integrationsHub = require('./patches/integrations-hub.js');
db.exec(integrationsHub.schema);
integrationsHub.seed(db);
integrationsHub.init(app, db, auth, (adminId, action, entity, details) => {}, uuidv4);

const aiFeatures = require('./patches/ai-features.js');
db.exec(aiFeatures.schema);
aiFeatures.seed(db);
aiFeatures.init(app, db, auth, (adminId, action, entity, details) => {}, uuidv4);

const notificationEngine = require('./patches/notification-engine.js');
db.exec(notificationEngine.schema);
notificationEngine.seed(db);
notificationEngine.init(app, db, auth, (adminId, action, entity, details) => {}, uuidv4);
const sharedNotifications = require('./shared-notifications.js');
sharedNotifications.set(notificationEngine);

const workflows = require('./patches/workflows.js');
db.exec(workflows.schema);
workflows.seed(db);
workflows.init(app, db, auth, (adminId, action, entity, details) => {}, uuidv4);

const enhancementLayer = require('./patches/enhancement-layer.js');
db.exec(enhancementLayer.schema);
enhancementLayer.seed(db);
enhancementLayer.init(app, db, auth, (adminId, action, entity, details) => {
  try {
    db.prepare('INSERT INTO audit_logs (admin_id, action, entity_type, new_values) VALUES (?,?,?,?)').run(adminId, action, entity, JSON.stringify(details || {}));
  } catch (e) {}
}, uuidv4);

// Audit helper used by all new patches
const audit = (req, action, details) => {
  try {
    const adminId = req?.user?.admin_id || 'global';
    db.prepare('INSERT INTO audit_log (admin_id, action, details, ip_address) VALUES (?,?,?,?)').run(adminId, action, JSON.stringify(details || {}), req?.ip || '');
  } catch (e) {}
};

// ── Load Feature Patches (v3 additions) ────────────────────
const formWizard = require('./patches/form-wizard.js');
db.exec(formWizard.schema); formWizard.seed(db);
formWizard.init(app, db, auth, audit, uuidv4);

const enhancedMeetings = require('./patches/enhanced-meetings.js');
db.exec(enhancedMeetings.schema); enhancedMeetings.seed(db);
enhancedMeetings.init(app, db, auth, audit, uuidv4);

const staffManagement = require('./patches/staff-management.js');
db.exec(staffManagement.schema); staffManagement.seed(db);
staffManagement.init(app, db, auth, audit, uuidv4);

const invoiceSystem = require('./patches/invoice-system.js');
db.exec(invoiceSystem.schema); invoiceSystem.seed(db);
invoiceSystem.init(app, db, auth, audit, uuidv4);

const surveyFeedback = require('./patches/survey-feedback.js');
db.exec(surveyFeedback.schema); surveyFeedback.seed(db);
surveyFeedback.init(app, db, auth, audit, uuidv4);

const abTesting = require('./patches/ab-testing.js');
db.exec(abTesting.schema); abTesting.seed(db);
abTesting.init(app, db, auth, audit, uuidv4);

const notificationPrefs = require('./patches/notification-preferences.js');
db.exec(notificationPrefs.schema); notificationPrefs.seed(db);
notificationPrefs.init(app, db, auth, audit, uuidv4);

const clientPortal = require('./patches/client-portal.js');
db.exec(clientPortal.schema); clientPortal.seed(db);
clientPortal.init(app, db, auth, audit, uuidv4);

const ms365 = require('./patches/microsoft-365-integration.js');
db.exec(ms365.schema); ms365.seed(db);
ms365.init(app, db, auth, audit, uuidv4);

// Load public endpoints (no-auth routes for public booking, password reset, etc.)
const publicEndpoints = require('./patches/public-endpoints.js');
publicEndpoints(app, db, auth, audit, uuidv4);

// Load team invitation system
const teamInvitations = require('./patches/team-invitations.js');
db.exec(teamInvitations.schema);
teamInvitations.seed(db);
teamInvitations.init(app, db, auth, audit, uuidv4);

// Load maintenance mode
const maintenanceMode = require('./patches/maintenance-mode.js');
db.exec(maintenanceMode.schema); maintenanceMode.seed(db);
maintenanceMode.init(app, db, auth, audit, uuidv4);

// Load campaign & drip system
const campaignsModule = require('./patches/campaigns.js');
db.exec(campaignsModule.schema); campaignsModule.seed(db);
campaignsModule.init(app, db, auth, audit, uuidv4);

// Load Stripe Customer Portal
const stripePortal = require('./patches/stripe-portal.js');
stripePortal.init(app, db, auth, audit, uuidv4);

// Load push notifications service
const pushService = require('./services/push-notifications.js');
pushService.saveSubscription(app, db, auth);
app.locals.pushService = pushService;

// Load backup management
const backupManagement = require('./patches/backup-management.js');
backupManagement.init(app, db, auth, audit);

// Load integrations API
const integrationsAPI = require('./patches/integrations-api.js');
db.exec(integrationsAPI.schema);
integrationsAPI.init(app, db, auth, audit, uuidv4);

// ============================================================
//  AUTO-LOAD ALL REMAINING PATCHES
//  Patches not yet explicitly loaded above are auto-discovered
//  and registered with safe defaults (schema + init + seed).
// ============================================================
const LOADED_PATCHES = new Set([
  'crm-suite.js', 'crm-enhancements.js', 'crm-ultimate.js', 'crm-360-engine.js',
  'integrations-hub.js', 'ai-features.js', 'notification-engine.js', 'workflows.js',
  'enhancement-layer.js', 'form-wizard.js', 'enhanced-meetings.js', 'staff-management.js',
  'invoice-system.js', 'survey-feedback.js', 'ab-testing.js', 'notification-preferences.js',
  'client-portal.js', 'microsoft-365-integration.js', 'public-endpoints.js',
  'team-invitations.js', 'maintenance-mode.js', 'campaigns.js', 'stripe-portal.js',
  'backup-management.js', 'integrations-api.js',
]);

// Priority order for patches that depend on others
const PATCH_LOAD_ORDER = [
  'crm-system.js', 'crm-customization.js', 'sales-marketing.js',
  'inventory-warehouse.js', 'pos-system.js', 'payment-integration.js', 'shipment-logistics.js',
  'pharma-domain.js', 'pharma-booking.js', 'industry-templates.js', 'industry-booking.js',
  'social-media-integration.js', 'social-media-advanced.js', 'omnichannel-communication.js',
  'seo-suite.js', 'analytics-advanced.js', 'google-business-integration.js',
  'cloud-storage.js', 'workflow-engine.js', 'whatsapp-enhancements.js',
  'deployment-infrastructure.js', 'mobile-api.js', 'public-api.js',
  'compliance-suite.js', 'security-hardening.js', 'security-enhancements.js', 'security-layer.js',
  'i18n-pwa.js', 'advanced-search.js', 'video-conferencing.js', 'webhook-retry-engine.js',
  'reporting-export.js', 'api-integrations.js', 'communication-hub.js',
  'calendar-scheduling.js', 'meeting-integrations.js', 'ai-automation.js',
  'ecommerce-suite.js', 'ecommerce-full-suite.js', 'marketing-automation.js',
  'customer-pipeline.js', 'performance-security-suite.js', 'advanced-scheduler.js',
  'booking-enhancements.js', 'analytics-dashboard.js', 'landing-page-engine.js',
  'voip-funnel-blog.js',
];

function safeLoadPatch(filename) {
  if (LOADED_PATCHES.has(filename)) return;
  const fullPath = path.join(__dirname, 'patches', filename);
  if (!fs.existsSync(fullPath)) {
    return;
  }
  try {
    const mod = require(fullPath);
    if (mod.schema && typeof mod.schema === 'string') {
      try { db.exec(mod.schema); } catch (e) { /* already exists or non-critical */ }
    }
    if (mod.seed && typeof mod.seed === 'function') {
      try { mod.seed(db); } catch (e) { /* non-critical */ }
    }
    if (mod.init && typeof mod.init === 'function') {
      try { mod.init(app, db, auth, audit, uuidv4); } catch (e) {
        // Some patches use 5-arg signature, try with fewer args
        try { mod.init(app, db, auth, audit); } catch (e2) {
          try { mod.init(app, db, auth); } catch (e3) {
            /* skip if signature mismatch */
          }
        }
      }
    } else if (typeof mod === 'function') {
      try { mod(app, db, auth, audit, uuidv4); } catch (e) {
        try { mod(app, db, auth); } catch (e2) { /* skip */ }
      }
    }
    LOADED_PATCHES.add(filename);
  } catch (e) {
    console.warn(`[patch] Failed to load ${filename}: ${e.message}`);
  }
}

// Load in priority order
PATCH_LOAD_ORDER.forEach(safeLoadPatch);

// Load any remaining patches not in priority list
const allPatches = fs.readdirSync(path.join(__dirname, 'patches'))
  .filter(f => f.endsWith('.js') && !LOADED_PATCHES.has(f));
allPatches.forEach(safeLoadPatch);

console.log(`[patches] Loaded ${LOADED_PATCHES.size} patches total`);

// ── Seed default admin & global settings ─────────────────────
function seedDefaults() {
  const existing = db.prepare('SELECT count(*) as c FROM admins').get().c;
  if (existing === 0) {
    const defaultPw = require('crypto').randomBytes(16).toString('hex').slice(0, 12);
    const pw = bcrypt.hashSync(defaultPw, 10);
    db.prepare('INSERT INTO admins (id, email, password, name) VALUES (?,?,?,?)')
      .run(uuidv4(), 'admin@bookme.local', pw, 'Admin');
    console.log('\n' + '═'.repeat(60));
    console.log('  🔐 FIRST RUN — Save this password securely:');
    console.log('  URL:    http://localhost:3001/login');
    console.log('  Email:  admin@bookme.local');
    console.log('  Pass:   ' + defaultPw);
    console.log('  ⚠️    Change it immediately after login!');
    console.log('═'.repeat(60) + '\n');
  }

  // Ensure critical tables for new features exist
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id TEXT PRIMARY KEY, admin_id TEXT NOT NULL, token TEXT NOT NULL,
      expires_at TEXT NOT NULL, used INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )`);
    db.exec(`CREATE TABLE IF NOT EXISTS email_verifications (
      id TEXT PRIMARY KEY, admin_id TEXT NOT NULL, email TEXT NOT NULL,
      token TEXT NOT NULL, expires_at TEXT NOT NULL, used INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )`);
    db.exec(`ALTER TABLE admins ADD COLUMN email_verified INTEGER DEFAULT 0`);
    db.exec(`CREATE TABLE IF NOT EXISTS push_subscriptions (id TEXT PRIMARY KEY, admin_id TEXT NOT NULL, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, user_agent TEXT, created_at TEXT DEFAULT (datetime('now')))`);
    db.exec(`CREATE TABLE IF NOT EXISTS user_rate_limits (key TEXT PRIMARY KEY, count INTEGER DEFAULT 0, reset_at TEXT, created_at TEXT DEFAULT (datetime('now')))`);
  } catch(e) { /* table may exist */ }
  const defs = [
    ['site_name',    'BookMe'],
    ['site_tagline', 'Landing Pages with Smart Booking & Chat'],
    ['primary_color','#3b82f6'],
    ['default_page', 'home']
  ];
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key,value) VALUES (?,?)');
  defs.forEach(([k,v]) => ins.run(k, v));

  // Seed templates
  seedTemplates();
}
seedDefaults();
seedTemplates();

function seedTemplates() {
  const count = db.prepare('SELECT count(*) as c FROM templates').get().c;
  if (count > 0) return;

  const templates = [
    {
      id: uuidv4(), name: 'Modern SaaS', category: 'business',
      content: JSON.stringify({ layout: 'full-width', style: 'modern' }),
      theme: JSON.stringify({
        primary_color: '#6366f1', secondary_color: '#4f46e5', accent_color: '#f59e0b',
        background_color: '#ffffff', text_color: '#1e1b4b', heading_font: 'Inter',
        body_font: 'Inter', heading_weight: 800, body_weight: 400,
        border_radius: 16, button_style: 'rounded-full', font_size_base: 16,
        gradient_header: 'linear-gradient(135deg, #6366f1, #8b5cf6, #a855f7)',
        card_shadow: '0 10px 40px rgba(99,102,241,0.15)', section_padding: 80
      }),
      animations: JSON.stringify({ fadeIn: true, slideUp: true, stagger: true }),
      sections: JSON.stringify([
        { type: 'hero', sort_order: 0 },
        { type: 'logos', sort_order: 1 },
        { type: 'features', sort_order: 2 },
        { type: 'counters', sort_order: 3 },
        { type: 'testimonials', sort_order: 4 },
        { type: 'pricing', sort_order: 5 },
        { type: 'faq', sort_order: 6 },
        { type: 'cta_banner', sort_order: 7 },
        { type: 'contact', sort_order: 8 },
        { type: 'footer', sort_order: 9 }
      ])
    },
    {
      id: uuidv4(), name: 'Agency Creative', category: 'creative',
      content: JSON.stringify({ layout: 'split', style: 'bold' }),
      theme: JSON.stringify({
        primary_color: '#f43f5e', secondary_color: '#be123c', accent_color: '#fbbf24',
        background_color: '#0f0f0f', text_color: '#f8fafc', heading_font: 'Space Grotesk',
        body_font: 'Inter', heading_weight: 700, body_weight: 400,
        border_radius: 0, button_style: 'sharp', font_size_base: 17,
        gradient_header: 'linear-gradient(135deg, #f43f5e, #f97316)',
        card_shadow: 'none', section_padding: 100
      }),
      animations: JSON.stringify({ fadeIn: true, slideLeft: true, scaleIn: true }),
      sections: JSON.stringify([
        { type: 'hero', sort_order: 0 },
        { type: 'video_bg', sort_order: 1 },
        { type: 'portfolio', sort_order: 2 },
        { type: 'testimonials', sort_order: 3 },
        { type: 'team', sort_order: 4 },
        { type: 'cta_banner', sort_order: 5 },
        { type: 'footer', sort_order: 6 }
      ])
    },
    {
      id: uuidv4(), name: 'E-Commerce Shop', category: 'ecommerce',
      content: JSON.stringify({ layout: 'grid', style: 'clean' }),
      theme: JSON.stringify({
        primary_color: '#059669', secondary_color: '#047857', accent_color: '#f97316',
        background_color: '#f9fafb', text_color: '#111827', heading_font: 'Poppins',
        body_font: 'Inter', heading_weight: 600, body_weight: 400,
        border_radius: 12, button_style: 'rounded', font_size_base: 15,
        gradient_header: 'linear-gradient(135deg, #059669, #10b981)',
        card_shadow: '0 4px 20px rgba(0,0,0,0.06)', section_padding: 60
      }),
      animations: JSON.stringify({ fadeIn: true, slideUp: true, stagger: true }),
      sections: JSON.stringify([
        { type: 'hero', sort_order: 0 },
        { type: 'gallery', sort_order: 1 },
        { type: 'features', sort_order: 2 },
        { type: 'pricing', sort_order: 3 },
        { type: 'testimonials', sort_order: 4 },
        { type: 'faq', sort_order: 5 },
        { type: 'contact', sort_order: 6 },
        { type: 'footer', sort_order: 7 }
      ])
    },
    {
      id: uuidv4(), name: 'Product Launch', category: 'marketing',
      content: JSON.stringify({ layout: 'centered', style: 'minimal' }),
      theme: JSON.stringify({
        primary_color: '#0ea5e9', secondary_color: '#0284c7', accent_color: '#22d3ee',
        background_color: '#000000', text_color: '#ffffff', heading_font: 'Inter',
        body_font: 'Inter', heading_weight: 800, body_weight: 300,
        border_radius: 24, button_style: 'rounded-full', font_size_base: 16,
        gradient_header: 'linear-gradient(135deg, #0ea5e9, #22d3ee, #a78bfa)',
        card_shadow: '0 0 60px rgba(14,165,233,0.2)', section_padding: 90
      }),
      animations: JSON.stringify({ fadeIn: true, scaleIn: true, glow: true }),
      sections: JSON.stringify([
        { type: 'hero', sort_order: 0 },
        { type: 'countdown', sort_order: 1 },
        { type: 'video_bg', sort_order: 2 },
        { type: 'features', sort_order: 3 },
        { type: 'pricing', sort_order: 4 },
        { type: 'cta_banner', sort_order: 5 },
        { type: 'footer', sort_order: 6 }
      ])
    },
    {
      id: uuidv4(), name: 'Consultant Pro', category: 'professional',
      content: JSON.stringify({ layout: 'sidebar', style: 'professional' }),
      theme: JSON.stringify({
        primary_color: '#1e293b', secondary_color: '#334155', accent_color: '#3b82f6',
        background_color: '#ffffff', text_color: '#0f172a', heading_font: 'Georgia',
        body_font: 'Inter', heading_weight: 700, body_weight: 400,
        border_radius: 8, button_style: 'rounded', font_size_base: 16,
        gradient_header: 'linear-gradient(135deg, #1e293b, #475569)',
        card_shadow: '0 1px 3px rgba(0,0,0,0.08)', section_padding: 70
      }),
      animations: JSON.stringify({ fadeIn: true, slideUp: true }),
      sections: JSON.stringify([
        { type: 'hero', sort_order: 0 },
        { type: 'features', sort_order: 1 },
        { type: 'counters', sort_order: 2 },
        { type: 'testimonials', sort_order: 3 },
        { type: 'pricing', sort_order: 4 },
        { type: 'faq', sort_order: 5 },
        { type: 'contact', sort_order: 6 },
        { type: 'footer', sort_order: 7 }
      ])
    },
    {
      id: uuidv4(), name: 'Event Landing', category: 'events',
      content: JSON.stringify({ layout: 'full-width', style: 'festive' }),
      theme: JSON.stringify({
        primary_color: '#7c3aed', secondary_color: '#6d28d9', accent_color: '#fbbf24',
        background_color: '#faf5ff', text_color: '#1e1b4b', heading_font: 'Playfair Display',
        body_font: 'Inter', heading_weight: 700, body_weight: 400,
        border_radius: 20, button_style: 'rounded-full', font_size_base: 16,
        gradient_header: 'linear-gradient(135deg, #7c3aed, #a855f7, #ec4899)',
        card_shadow: '0 8px 30px rgba(124,58,237,0.12)', section_padding: 80
      }),
      animations: JSON.stringify({ fadeIn: true, bounceIn: true, stagger: true }),
      sections: JSON.stringify([
        { type: 'hero', sort_order: 0 },
        { type: 'countdown', sort_order: 1 },
        { type: 'speakers', sort_order: 2 },
        { type: 'schedule', sort_order: 3 },
        { type: 'gallery', sort_order: 4 },
        { type: 'pricing', sort_order: 5 },
        { type: 'faq', sort_order: 6 },
        { type: 'contact', sort_order: 7 },
        { type: 'footer', sort_order: 8 }
      ])
    },
    {
      id: uuidv4(), name: 'Restaurant', category: 'food',
      content: JSON.stringify({ layout: 'full-width', style: 'warm' }),
      theme: JSON.stringify({
        primary_color: '#92400e', secondary_color: '#78350f', accent_color: '#f59e0b',
        background_color: '#fffbeb', text_color: '#451a03', heading_font: 'Playfair Display',
        body_font: 'Lora', heading_weight: 700, body_weight: 400,
        border_radius: 16, button_style: 'rounded', font_size_base: 16,
        gradient_header: 'linear-gradient(135deg, #92400e, #f59e0b)',
        card_shadow: '0 4px 20px rgba(146,64,14,0.1)', section_padding: 70
      }),
      animations: JSON.stringify({ fadeIn: true, slideUp: true }),
      sections: JSON.stringify([
        { type: 'hero', sort_order: 0 },
        { type: 'gallery', sort_order: 1 },
        { type: 'menu', sort_order: 2 },
        { type: 'testimonials', sort_order: 3 },
        { type: 'reservation', sort_order: 4 },
        { type: 'contact', sort_order: 5 },
        { type: 'footer', sort_order: 6 }
      ])
    },
    {
      id: uuidv4(), name: 'Fitness Studio', category: 'fitness',
      content: JSON.stringify({ layout: 'split', style: 'energetic' }),
      theme: JSON.stringify({
        primary_color: '#dc2626', secondary_color: '#b91c1c', accent_color: '#facc15',
        background_color: '#0a0a0a', text_color: '#f9fafb', heading_font: 'Oswald',
        body_font: 'Inter', heading_weight: 700, body_weight: 400,
        border_radius: 4, button_style: 'sharp', font_size_base: 16,
        gradient_header: 'linear-gradient(135deg, #dc2626, #f97316)',
        card_shadow: '0 0 30px rgba(220,38,38,0.2)', section_padding: 80
      }),
      animations: JSON.stringify({ fadeIn: true, scaleIn: true, stagger: true }),
      sections: JSON.stringify([
        { type: 'video_bg', sort_order: 0 },
        { type: 'hero', sort_order: 1 },
        { type: 'features', sort_order: 2 },
        { type: 'counters', sort_order: 3 },
        { type: 'pricing', sort_order: 4 },
        { type: 'testimonials', sort_order: 5 },
        { type: 'cta_banner', sort_order: 6 },
        { type: 'footer', sort_order: 7 }
      ])
    }
  ];

  const ins = db.prepare('INSERT INTO templates (id,name,category,content,sections,theme,animations,download_count) VALUES (?,?,?,?,?,?,?,?)');
  templates.forEach(t => ins.run(t.id, t.name, t.category, t.content, t.sections, t.theme, t.animations, 0));
}

// ── Auth middleware ──────────────────────────────────────────
// ── Auth middleware ──────────────────────────────────────────
function auth(req, res, next) {
  const securityLib = require('./middlewares/security');
  const clientIp = securityLib.getClientIp(req);

  try {
    const blocked = db.prepare('SELECT * FROM ip_blocks WHERE ip_address = ? AND (permanent = 1 OR blocked_until > datetime(\'now\'))').get(clientIp);
    if (blocked) return res.status(403).json({ error: 'Access denied. Your IP has been blocked.' });
  } catch (e) { /* table may not exist yet */ }

  const loginCheck = securityLib.checkLoginAttempts(clientIp);
  if (!loginCheck.allowed) return res.status(429).json({ error: loginCheck.reason });

  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required' });
  const token = header.split(' ')[1].trim();
  if (!token || token.length < 20) {
    securityLib.recordLoginAttempt(clientIp, false);
    return res.status(401).json({ error: 'Invalid token format' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (!decoded || !decoded.id) throw new Error('Invalid token payload');
    req.admin = decoded;
    req.db = db;
    const suspicious = securityLib.detectSuspiciousActivity(req, db);
    if (suspicious.suspicious) {
      return res.status(400).json({ error: 'Suspicious request detected' });
    }
    next();
  } catch (err) {
    securityLib.recordLoginAttempt(clientIp, false);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ── WebSocket handler ────────────────────────────────────────
wss.on('connection', (ws, req) => {
  ws.isAlive = true;
  ws.on('pong', () => ws.isAlive = true);

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    switch (msg.type) {
      case 'auth': {
        try {
          const decoded = jwt.verify(msg.token, JWT_SECRET);
          if (!decoded || !decoded.id) throw new Error();
          ws.adminId = decoded.id;
          ws.role    = decoded.role || 'admin';
          ws.pageId  = msg.pageId || '';
          wsClients.set(ws, { adminId: decoded.id, role: decoded.role || 'admin', pageId: msg.pageId || '' });
          ws.send(JSON.stringify({ type: 'auth_ok', adminId: decoded.id }));
        } catch (e) {
          ws.send(JSON.stringify({ type: 'auth_error', error: 'Invalid token' }));
          ws.close();
        }
        break;
      }
      case 'chat_message': {
        const row = db.prepare(
          'INSERT INTO chat_messages (id,chat_id,sender_type,sender_name,message) VALUES (?,?,?,?,?)'
        ).run(uuidv4(), msg.chatId, 'agent', msg.senderName, msg.message);
        ws.clients.forEach(c => {
          if (c.readyState === 1 && c.pageId === msg.pageId) {
            c.send(JSON.stringify({ type:'chat_message', data: row }));
          }
        });
        break;
      }
      case 'typing': {
        ws.clients.forEach(c => {
          if (c.readyState === 1 && c.pageId === msg.pageId && c !== ws) {
            c.send(JSON.stringify({ type:'typing', isTyping: msg.isTyping }));
          }
        });
        break;
      }
      case 'booking_update': {
        ws.clients.forEach(c => {
          if (c.readyState === 1 && c.pageId === msg.pageId) {
            c.send(JSON.stringify({ type:'booking_update', data: msg.data }));
          }
        });
        break;
      }
      default: break;
    }
  });

  ws.on('close', () => {
    wsClients.delete(ws);
  });
});

setInterval(() => {
  wss.clients.forEach(ws => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

function broadcast(payload, pageId) {
  wss.clients.forEach(c => {
    if (c.readyState === 1 && c.pageId === pageId) {
      c.send(JSON.stringify(payload));
    }
  });
}

// ── Email helper ─────────────────────────────────────────────
async function sendEmail({ to, subject, html, text }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST) return; // email disabled

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST, port: +SMTP_PORT, secure: +SMTP_PORT === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  await transporter.sendMail({ from: SMTP_USER, to, subject, html, text });
}

// ── WhatsApp helper ──────────────────────────────────────────
async function sendWhatsApp({ phone, message, pageId }) {
  const row = db.prepare('SELECT * FROM whatsapp_accounts WHERE page_id=? LIMIT 1').get(pageId);
  if (!row || !row.active) return;

  if (row.provider === 'twilio') {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${row.api_key}/Messages.json`;
    await axios.post(url, null, {
      params: { To: `whatsapp:${phone}`, From: `whatsapp:${row.phone_number}`, Body: message },
      auth: { username: row.api_key, password: row.api_secret || '' }
    });
  } else if (row.provider === 'baileys') {
    // Placeholder – handled by Node microservice in production
    console.log('[WhatsApp] Message to', phone, ':', message);
  }
}

// ── Google Meet helper ───────────────────────────────────────
async function createMeetLink(title) {
  // Returns a deterministic placeholder; in production use Google Calendar API
  const id = crypto.randomBytes(6).toString('hex');
  return `https://meet.google.com/${id}`;
}

// ============================================================
//  ROUTES
// ============================================================

// ── 1. Setup / Onboarding ────────────────────────────────────

// GET setup status
app.get('/api/setup/status', (req, res) => {
  const count = db.prepare('SELECT count(*) as c FROM admins').get().c;
  res.json({ completed: count > 0 });
});

// POST setup – create first admin
app.post('/api/setup', (req, res) => {
  const { email, password, name, siteName } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const pw = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO admins (id,email,password,name) VALUES (?,?,?,?)')
    .run(uuidv4(), email, pw, name || 'Admin');
  if (siteName) {
    db.prepare('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)').run('site_name', siteName);
  }
  res.json({ message: 'Setup complete' });
});

// ── 2. Auth ──────────────────────────────────────────────────

app.post('/api/auth/login', strictUserLimiter, (req, res) => {
  const { email, password } = req.body;
  const admin = db.prepare('SELECT * FROM admins WHERE email=?').get(email);
  if (!admin || !bcrypt.compareSync(password, admin.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: admin.id, email: admin.email, role: admin.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role } });
});

app.post('/api/auth/register', auth, (req, res) => {
  const { email, password, name, role } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Required fields missing' });
  const pw = bcrypt.hashSync(password, 10);
  const id = uuidv4();
  db.prepare('INSERT INTO admins (id,email,password,name,role) VALUES (?,?,?,?,?)').run(id, email, pw, name, role || 'admin');
  logAudit(req.admin.id, 'user_create', `Created user ${email}`);
  res.json({ id, email, name, role });
});

app.get('/api/auth/me', auth, (req, res) => {
  const admin = db.prepare('SELECT id,email,name,role FROM admins WHERE id=?').get(req.admin.id);
  res.json(admin);
});

app.put('/api/auth/me', auth, (req, res) => {
  const { name, currentPassword, newPassword } = req.body;
  if (newPassword) {
    const admin = db.prepare('SELECT password FROM admins WHERE id=?').get(req.admin.id);
    if (currentPassword && !bcrypt.compareSync(currentPassword, admin.password)) {
      return res.status(400).json({ error: 'Current password incorrect' });
    }
    db.prepare('UPDATE admins SET password=?, name=? WHERE id=?').run(bcrypt.hashSync(newPassword, 10), name, req.admin.id);
  } else {
    db.prepare('UPDATE admins SET name=? WHERE id=?').run(name, req.admin.id);
  }
  res.json({ message: 'Updated' });
});

// ── 3. Pages (Landing Pages) ─────────────────────────────────

app.get('/api/pages', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM pages ORDER BY created_at DESC').all();
  res.json(rows);
});

app.get('/api/pages/:id', auth, (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE id=?').get(req.params.id);
  if (!page) return res.status(404).json({ error: 'Not found' });
  const sections = db.prepare('SELECT * FROM sections WHERE page_id=? ORDER BY sort_order').all(req.params.id);
  const settings = db.prepare('SELECT * FROM widget_settings WHERE page_id=?').get(req.params.id);
  res.json({ ...page, sections, widgetSettings: settings });
});

app.post('/api/pages', auth, (req, res) => {
  const { title, slug, domain } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO pages (id,title,slug,domain) VALUES (?,?,?,?)').run(id, title, slug, domain);
  // Default sections
  const defaults = [
    ['hero',     'Hero',     JSON.stringify({ headline:'Welcome', subheadline:'', ctaText:'Get Started', ctaLink:'#contact' }), 0],
    ['features', 'Features', JSON.stringify({ items:[] }), 1],
    ['contact',  'Contact',  JSON.stringify({ fields:['name','email','phone'], heading:'Contact Us' }), 2],
    ['footer',   'Footer',   JSON.stringify({ text:'© 2025 All rights reserved', links:[] }), 3],
  ];
  const si = db.prepare('INSERT INTO sections (id,page_id,type,content,sort_order) VALUES (?,?,?,?,?)');
  defaults.forEach(([type, label, content, sort]) => si.run(uuidv4(), id, type, content, sort));
  // Default services
  const svcIns = db.prepare('INSERT INTO services (id,page_id,name,duration_min,price) VALUES (?,?,?,?,?)');
  const services = [
    ['30min Consultation', 30, 0],
    ['1 Hour Session', 60, 0],
    ['2 Hour Workshop', 120, 0]
  ];
  services.forEach(([name, dur, price]) => svcIns.run(uuidv4(), id, name, dur, price));
  // Default availability (Mon-Fri 9-5)
  const avIns = db.prepare('INSERT INTO availability (id,page_id,day_of_week,start_time,end_time) VALUES (?,?,?,?,?)');
  [1,2,3,4,5].forEach(day => avIns.run(uuidv4(), id, day, '09:00', '17:00'));
  // Widget settings
  db.prepare('INSERT INTO widget_settings (id,page_id) VALUES (?,?)').run(uuidv4(), id);
  logAudit(req.admin.id, 'page_create', `Created page "${title}" (${id})`);
  res.json({ id, title, slug, domain });
});

app.put('/api/pages/:id', auth, (req, res) => {
  const { title, slug, domain, is_published, settings } = req.body;
  db.prepare('UPDATE pages SET title=?,slug=?,domain=?,is_published=?,settings=?,updated_at=datetime(\'now\') WHERE id=?')
    .run(title, slug, domain, is_published ? 1 : 0, JSON.stringify(settings || {}), req.params.id);
  logAudit(req.admin.id, 'page_update', `Updated page ${req.params.id}`);
  res.json({ message: 'Updated' });
});

app.delete('/api/pages/:id', auth, (req, res) => {
  db.prepare('DELETE FROM pages WHERE id=?').run(req.params.id);
  logAudit(req.admin.id, 'page_delete', `Deleted page ${req.params.id}`);
  res.json({ message: 'Deleted' });
});

// ── 4. Sections (page content blocks) ────────────────────────

app.get('/api/pages/:pageId/sections', auth, (req, res) => {
  const sections = db.prepare('SELECT * FROM sections WHERE page_id=? ORDER BY sort_order').all(req.params.pageId);
  res.json(sections);
});

app.post('/api/pages/:pageId/sections', auth, (req, res) => {
  const { type, content, styles, sort_order } = req.body;
  const id = uuidv4();
  const maxSort = db.prepare('SELECT max(sort_order) as m FROM sections WHERE page_id=?').get(req.params.pageId).m || 0;
  db.prepare('INSERT INTO sections (id,page_id,type,content,styles,sort_order) VALUES (?,?,?,?,?,?)')
    .run(id, req.params.pageId, type, JSON.stringify(content || {}), JSON.stringify(styles || {}), sort_order ?? maxSort + 1);
  logAudit(req.admin.id, 'section_add', `Added ${type} to page ${req.params.pageId}`);
  res.json({ id });
});

app.put('/api/sections/:id', auth, (req, res) => {
  const { content, styles, sort_order, visible } = req.body;
  db.prepare('UPDATE sections SET content=?,styles=?,sort_order=?,visible=? WHERE id=?')
    .run(JSON.stringify(content), JSON.stringify(styles), sort_order, visible ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/sections/:id', auth, (req, res) => {
  db.prepare('DELETE FROM sections WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── 5. Submissions (form leads) ──────────────────────────────

app.get('/api/submissions', auth, (req, res) => {
  const { pageId, form_type, status } = req.query;
  let sql = 'SELECT * FROM submissions WHERE 1=1', params = [];
  if (pageId)   { sql += ' AND page_id=?'; params.push(pageId); }
  if (form_type){ sql += ' AND form_type=?'; params.push(form_type); }
  if (status)   { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

app.put('/api/submissions/:id/status', auth, (req, res) => {
  db.prepare('UPDATE submissions SET status=? WHERE id=?').run(req.body.status, req.params.id);
  res.json({ message: 'Updated' });
});

// ── 6. Services ──────────────────────────────────────────────

app.get('/api/pages/:pageId/services', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM services WHERE page_id=? ORDER BY sort_order').all(req.params.pageId));
});

app.post('/api/pages/:pageId/services', auth, (req, res) => {
  const { name, description, duration_min, price, color, sort_order } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO services (id,page_id,name,description,duration_min,price,color,sort_order) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, req.params.pageId, name, description, duration_min || 30, price || 0, color || '#3b82f6', sort_order || 0);
  res.json({ id });
});

app.put('/api/services/:id', auth, (req, res) => {
  const { name, description, duration_min, price, color, active, sort_order } = req.body;
  db.prepare('UPDATE services SET name=?,description=?,duration_min=?,price=?,color=?,active=?,sort_order=? WHERE id=?')
    .run(name, description, duration_min, price, color, active ? 1 : 0, sort_order, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/services/:id', auth, (req, res) => {
  db.prepare('DELETE FROM services WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── 7. Availability ──────────────────────────────────────────

app.get('/api/pages/:pageId/availability', auth, (req, res) => {
  const slots = db.prepare('SELECT * FROM availability WHERE page_id=?').all(req.params.pageId);
  const blackouts = db.prepare('SELECT * FROM blackouts WHERE page_id=?').all(req.params.pageId);
  res.json({ slots, blackouts });
});

app.post('/api/pages/:pageId/availability', auth, (req, res) => {
  const { day_of_week, start_time, end_time } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO availability (id,page_id,day_of_week,start_time,end_time) VALUES (?,?,?,?,?)')
    .run(id, req.params.pageId, day_of_week, start_time, end_time);
  res.json({ id });
});

app.post('/api/pages/:pageId/blackouts', auth, (req, res) => {
  const { date, reason } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO blackouts (id,page_id,date,reason) VALUES (?,?,?,?)').run(id, req.params.pageId, date, reason);
  res.json({ id });
});

app.delete('/api/blackouts/:id', auth, (req, res) => {
  db.prepare('DELETE FROM blackouts WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── 8. Bookings (Calendar) ───────────────────────────────────

// PUBLIC: Get available slots for a date
app.get('/api/pages/:pageId/bookings/availability', (req, res) => {
  const { date, service_id } = req.query;
  const services = db.prepare('SELECT * FROM services WHERE page_id=? AND active=1').all(req.params.pageId);
  const slots = db.prepare('SELECT * FROM availability WHERE page_id=?').all(req.params.pageId);
  const blackouts = db.prepare('SELECT date FROM blackouts WHERE page_id=?').all(req.params.pageId).map(r => r.date);

  if (!date) return res.json({ services, slots, blackouts });

  // Determine day of week for selected date
  const d = new Date(date + 'T00:00:00');
  const dayOfWeek = d.getDay(); // 0=Sun, 1=Mon...

  const daySlots = slots.filter(s => s.day_of_week === dayOfWeek);

  // Get existing bookings for this date
  const bookings = db.prepare('SELECT time_slot FROM bookings WHERE page_id=? AND date=?').all(req.params.pageId, date);

  const available = [];
  daySlots.forEach(slot => {
    let [sh, sm] = slot.start_time.split(':').map(Number);
    let [eh] = slot.end_time.split(':').map(Number);
    const svc = services.find(sv => sv.id === (service_id || services[0]?.id)) || services[0];
    const dur = svc ? svc.duration_min : 30;
    while (sh < eh) {
      const timeStr = `${String(sh).padStart(2,'0')}:${String(sm).padStart(2,'0')}`;
      const isTaken = bookings.some(b => b.time_slot === timeStr);
      if (!isTaken) available.push({ time: timeStr, available: true });
      sh += Math.floor((sm + dur) / 60);
      sm = (sm + dur) % 60;
    }
  });

  res.json({ available, services, date });
});

// PUBLIC: Create a booking
app.post('/api/pages/:pageId/bookings', async (req, res) => {
  const { visitor_name, visitor_email, visitor_phone, date, time_slot, service_id, notes } = req.body;
  if (!visitor_name || !visitor_email || !date || !time_slot) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const service = db.prepare('SELECT * FROM services WHERE id=?').get(service_id);
  const meetLink = await createMeetLink(`${visitor_name} - Booking`);

  const id = uuidv4();
  db.prepare('INSERT INTO bookings (id,page_id,service_id,visitor_name,visitor_email,visitor_phone,date,time_slot,duration_min,notes,meet_link) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, req.params.pageId, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, service?.duration_min || 30, notes || '', meetLink);

  // Send confirmation email
  try {
    const svcName = service?.name || 'Consultation';
    const page = db.prepare('SELECT title FROM pages WHERE id=?').get(req.params.pageId);
    await sendEmail({
      to: visitor_email,
      subject: `Booking Confirmed – ${page?.title || 'BookMe'}`,
      html: `<h2>Booking Confirmed!</h2><p>Hi ${visitor_name},</p><p>Your ${svcName} is confirmed for <strong>${date} at ${time_slot}</strong>.</p>
             <p>Join here: <a href="${meetLink}">${meetLink}</a></p><p>See you soon!</p>`
    });
  } catch (e) { console.error('Email error:', e.message); }

  // Send WhatsApp notification to admin
  try {
    const waRow = db.prepare('SELECT phone_number FROM whatsapp_accounts WHERE page_id=? AND active=1 LIMIT 1').get(req.params.pageId);
    if (waRow?.phone_number) {
      await sendWhatsApp({
        phone: waRow.phone_number,
        pageId: req.params.pageId,
        message: `📅 New Booking!\n${visitor_name} booked ${service?.name} on ${date} at ${time_slot}\nEmail: ${visitor_email}\nPhone: ${visitor_phone || 'N/A'}`
      });
    }
  } catch (e) { console.error('WhatsApp error:', e.message); }

  // Broadcast to WS
  broadcast({ type: 'booking_new', data: { id, visitor_name, date, time_slot, meet_link: meetLink } }, req.params.pageId);

  // Schedule reminder (handled by reminder job below)
  res.json({ id, meet_link: meetLink, status: 'confirmed' });
});

// ADMIN: All bookings
app.get('/api/pages/:pageId/bookings', auth, (req, res) => {
  const { from, to, status } = req.query;
  let sql = 'SELECT * FROM bookings WHERE page_id=?', params = [req.params.pageId];
  if (from) { sql += ' AND date>=?'; params.push(from); }
  if (to)   { sql += ' AND date<=?'; params.push(to); }
  if (status){ sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY date DESC, time_slot DESC';
  res.json(db.prepare(sql).all(...params));
});

app.put('/api/bookings/:id', auth, async (req, res) => {
  const { status, notes, time_slot, date } = req.body;
  db.prepare('UPDATE bookings SET status=?,notes=? WHERE id=?').run(status || 'confirmed', notes || '', req.params.id);
  const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
  if (status === 'cancelled' || status === 'rescheduled') {
    try {
      await sendEmail({
        to: booking.visitor_email,
        subject: `Booking ${status === 'cancelled' ? 'Cancelled' : 'Rescheduled'}`,
        html: `<p>Hi ${booking.visitor_name}, your booking for ${booking.date} at ${booking.time_slot} has been ${status}.</p>`
      });
    } catch(e) { if (e.message && !e.message.includes('ECONNREFUSED')) console.error('Booking notify error:', e.message); }
  }
  broadcast({ type: 'booking_update', data: { id: req.params.id, status } }, booking.page_id);
  res.json({ message: 'Updated' });
});

app.delete('/api/bookings/:id', auth, (req, res) => {
  db.prepare('DELETE FROM bookings WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── 9. Chat Wizard ───────────────────────────────────────────

// PUBLIC: Start a new chat session
app.post('/api/pages/:pageId/chats/start', (req, res) => {
  const { visitor_name, visitor_email, visitor_phone } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO chats (id,page_id,visitor_name,visitor_email,visitor_phone) VALUES (?,?,?,?,?)')
    .run(id, req.params.pageId, visitor_name, visitor_email, visitor_phone);

  // System welcome message
  const welcomeMsg = '👋 Hi! Welcome to our chat. How can we help you today?';
  db.prepare('INSERT INTO chat_messages (id,chat_id,sender_type,sender_name,message) VALUES (?,?,?,?,?)')
    .run(uuidv4(), id, 'system', 'Bot', welcomeMsg);

  broadcast({ type: 'chat_new', data: { id, visitor_name, visitor_email, visitor_phone } }, req.params.pageId);

  // Notify admin via WhatsApp
  (async () => {
    try {
      const waRow = db.prepare('SELECT phone_number FROM whatsapp_accounts WHERE page_id=? AND active=1 LIMIT 1').get(req.params.pageId);
      if (waRow?.phone_number) {
        await sendWhatsApp({
          phone: waRow.phone_number, pageId: req.params.pageId,
          message: `💬 New Chat!\n${visitor_name || 'Anonymous'} started a chat.\nEmail: ${visitor_email || 'N/A'}`
        });
      }
    } catch (e) {}
  })();

  res.json({ id, welcomeMsg });
});

// PUBLIC: Send visitor message
app.post('/api/chats/:id/messages', (req, res) => {
  const { message } = req.body;
  const chat = db.prepare('SELECT * FROM chats WHERE id=?').get(req.params.id);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });

  const mid = uuidv4();
  db.prepare('INSERT INTO chat_messages (id,chat_id,sender_type,sender_name,message) VALUES (?,?,?,?,?)')
    .run(mid, req.params.id, 'visitor', chat.visitor_name, message);

  broadcast({ type: 'chat_message', data: { id: mid, chat_id: req.params.id, sender_type: 'visitor', message } }, chat.page_id);

  // Notify admin on WhatsApp for new message
  (async () => {
    try {
      const waRow = db.prepare('SELECT phone_number FROM whatsapp_accounts WHERE page_id=? AND active=1 LIMIT 1').get(chat.page_id);
      if (waRow?.phone_number) {
        await sendWhatsApp({
          phone: waRow.phone_number, pageId: chat.page_id,
          message: `💬 New message from ${chat.visitor_name}:\n"${message.substring(0, 200)}"`
        });
      }
    } catch (e) {}
  })();

  res.json({ id: mid });
});

// ADMIN: Send agent message
app.post('/api/chats/:id/reply', auth, (req, res) => {
  const { message } = req.body;
  const chat = db.prepare('SELECT * FROM chats WHERE id=?').get(req.params.id);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });

  const mid = uuidv4();
  db.prepare('INSERT INTO chat_messages (id,chat_id,sender_type,sender_name,message) VALUES (?,?,?,?,?)')
    .run(mid, req.params.id, 'agent', req.admin.name, message);

  broadcast({ type: 'chat_message', data: { id: mid, chat_id: req.params.id, sender_type: 'agent', sender_name: req.admin.name, message } }, chat.page_id);
  res.json({ id: mid });
});

// ADMIN: List chats
app.get('/api/pages/:pageId/chats', auth, (req, res) => {
  const { status } = req.query;
  let sql = 'SELECT * FROM chats WHERE page_id=?', params = [req.params.pageId];
  if (status) { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/chats/:id/messages', (req, res) => {
  const msgs = db.prepare('SELECT * FROM chat_messages WHERE chat_id=? ORDER BY created_at').all(req.params.id);
  res.json(msgs);
});

app.put('/api/chats/:id/close', auth, (req, res) => {
  db.prepare('UPDATE chats SET status="closed",closed_at=datetime("now") WHERE id=?').run(req.params.id);
  res.json({ message: 'Closed' });
});

app.put('/api/chats/:id/assign', auth, (req, res) => {
  db.prepare('UPDATE chats SET assigned_to=? WHERE id=?').run(req.body.adminId, req.params.id);
  res.json({ message: 'Assigned' });
});

// ── 10. WhatsApp Integration ─────────────────────────────────

app.get('/api/pages/:pageId/whatsapp', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM whatsapp_accounts WHERE page_id=? LIMIT 1').get(req.params.pageId);
  res.json(row || null);
});

app.put('/api/pages/:pageId/whatsapp', auth, (req, res) => {
  const { phone_number, api_key, api_secret, webhook_url, provider, active } = req.body;
  const existing = db.prepare('SELECT id FROM whatsapp_accounts WHERE page_id=? LIMIT 1').get(req.params.pageId);
  if (existing) {
    db.prepare('UPDATE whatsapp_accounts SET phone_number=?,api_key=?,api_secret=?,webhook_url=?,provider=?,active=? WHERE page_id=?')
      .run(phone_number, api_key, api_secret, webhook_url, provider, active ? 1 : 0, req.params.pageId);
  } else {
    db.prepare('INSERT INTO whatsapp_accounts (id,page_id,phone_number,api_key,api_secret,webhook_url,provider,active) VALUES (?,?,?,?,?,?,?,?)')
      .run(uuidv4(), req.params.pageId, phone_number, api_key, api_secret, webhook_url, provider, active ? 1 : 0);
  }
  res.json({ message: 'WhatsApp settings saved' });
});

// ── 11. Widget Settings ──────────────────────────────────────

app.get('/api/pages/:pageId/widget', (req, res) => {
  const row = db.prepare('SELECT * FROM widget_settings WHERE page_id=? LIMIT 1').get(req.params.pageId);
  res.json(row || null);
});

app.put('/api/pages/:pageId/widget', auth, (req, res) => {
  const s = req.body;
  db.prepare(`UPDATE widget_settings SET
    color=?,position=?,greeting=?,auto_open=?,collect_name=?,collect_email=?,collect_phone=?
    WHERE page_id=?`).run(s.color, s.position, s.greeting, s.auto_open ? 1 : 0, s.collect_name ? 1 : 0, s.collect_email ? 1 : 0, s.collect_phone ? 1 : 0, req.params.pageId);
  res.json({ message: 'Widget updated' });
});

// ── 12. Notifications ────────────────────────────────────────

app.get('/api/notifications', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM notifications').all());
});

app.put('/api/notifications/:id', auth, (req, res) => {
  const { template, enabled, trigger_before_min } = req.body;
  db.prepare('UPDATE notifications SET template=?,enabled=?,trigger_before_min=? WHERE id=?')
    .run(template, enabled ? 1 : 0, trigger_before_min, req.params.id);
  res.json({ message: 'Updated' });
});

// ── 13. Uploads (media for landing page) ────────────────────

app.post('/api/upload', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  res.json({ url: `/uploads/${req.file.filename}`, name: req.file.originalname, size: req.file.size });
});

// ── 14. QR Code for sharing page ─────────────────────────────

app.get('/api/pages/:id/qrcode', auth, async (req, res) => {
  const page = db.prepare('SELECT slug,domain FROM pages WHERE id=?').get(req.params.id);
  if (!page) return res.status(404).json({ error: 'Not found' });
  const url = page.domain || `${process.env.BASE_URL || 'http://localhost:' + PORT}/${page.slug}`;
  try {
    const qr = await QRCode.toDataURL(url);
    res.json({ qr, url });
  } catch {
    res.status(500).json({ error: 'QR generation failed' });
  }
});

// ── 15. Analytics ────────────────────────────────────────────

app.get('/api/pages/:pageId/analytics', auth, (req, res) => {
  const pageId = req.params.pageId;
  const days = parseInt(req.query.days) || 30;
  const cutoff = new Date(Date.now() - days * 86400000).toISOString();

  const views = db.prepare(
    `SELECT date(created_at) as day, count(*) as count
     FROM submissions WHERE page_id=? AND created_at >= ? GROUP BY day ORDER BY day`
  ).all(pageId, cutoff);

  const bookingStats = db.prepare(
    `SELECT status, count(*) as count FROM bookings WHERE page_id=? GROUP BY status`
  ).all(pageId);

  const chatCount = db.prepare('SELECT count(*) as c FROM chats WHERE page_id=? AND created_at >= ?').get(pageId, cutoff).c;
  const bookingCount = db.prepare('SELECT count(*) as c FROM bookings WHERE page_id=?').get(pageId).c;
  const subCount = db.prepare('SELECT count(*) as c FROM submissions WHERE page_id=?').get(pageId).c;

  res.json({ views, bookingStats, chatCount, bookingCount, subCount });
});

// ── 16. Site Settings ────────────────────────────────────────

app.get('/api/settings', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM settings').all();
  const obj = {};
  rows.forEach(r => obj[r.key] = r.value);
  res.json(obj);
});

app.put('/api/settings', auth, (req, res) => {
  const entries = Object.entries(req.body);
  const del = db.prepare('DELETE FROM settings');
  del.run();
  const ins = db.prepare('INSERT INTO settings (key,value) VALUES (?,?)');
  entries.forEach(([k, v]) => ins.run(k, String(v)));
  res.json({ message: 'Settings saved' });
});

// ── 17. Users Management ─────────────────────────────────────

app.get('/api/admins', auth, (req, res) => {
  res.json(db.prepare('SELECT id,email,name,role,created_at FROM admins').all());
});

app.put('/api/admins/:id', auth, (req, res) => {
  const { name, role } = req.body;
  db.prepare('UPDATE admins SET name=?,role=? WHERE id=?').run(name, role, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/admins/:id', auth, (req, res) => {
  if (req.params.id === req.admin.id) return res.status(400).json({ error: 'Cannot delete yourself' });
  db.prepare('DELETE FROM admins WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── 18. Audit Log ────────────────────────────────────────────

function logAudit(adminId, action, details) {
  db.prepare('INSERT INTO audit_log (id,admin_id,action,details) VALUES (?,?,?,?)').run(uuidv4(), adminId, action, details);
}

app.get('/api/audit-log', auth, (req, res) => {
  const { admin_id, action } = req.query;
  let sql = 'SELECT * FROM audit_log WHERE 1=1', params = [];
  if (admin_id) { sql += ' AND admin_id=?'; params.push(admin_id); }
  if (action) { sql += ' AND action=?'; params.push(action); }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

// ── 19. Email Templates ─────────────────────────────────────

app.get('/api/email-templates', auth, (req, res) => {
  const templates = [
    { id: 'booking-confirm', name: 'Booking Confirmation', type: 'email', event: 'booking_created', template: '<h2>Booking Confirmed!</h2><p>Your booking for {{date}} at {{time}} is confirmed.</p>' },
    { id: 'booking-reminder', name: 'Booking Reminder', type: 'email', event: 'booking_reminder', template: '<h2>Reminder</h2><p>Your booking is tomorrow at {{time}}.</p>' },
    { id: 'booking-cancelled', name: 'Booking Cancelled', type: 'email', event: 'booking_cancelled', template: '<h2>Cancelled</h2><p>Your booking has been cancelled.</p>' },
    { id: 'lead-notify', name: 'New Lead Notification', type: 'email', event: 'new_submission', template: '<h2>New Lead</h2><p>{{name}} submitted the form.</p>' },
    { id: 'chat-welcome', name: 'Chat Welcome', type: 'chat', event: 'chat_start', template: 'Hi! How can we help you today?' }
  ];
  res.json(templates);
});

// ── 20. Templates Gallery ────────────────────────────────────

app.get('/api/templates', auth, (req, res) => {
  const { category, search } = req.query;
  let sql = 'SELECT * FROM templates WHERE 1=1', params = [];
  if (category) { sql += ' AND category=?'; params.push(category); }
  if (search) { sql += ' AND name LIKE ?'; params.push('%' + search + '%'); }
  sql += ' ORDER BY download_count DESC, created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/templates/:id', auth, (req, res) => {
  const tpl = db.prepare('SELECT * FROM templates WHERE id=?').get(req.params.id);
  if (!tpl) return res.status(404).json({ error: 'Template not found' });
  res.json(tpl);
});

app.post('/api/pages/from-template', auth, (req, res) => {
  const { template_id, title, slug } = req.body;
  const tpl = db.prepare('SELECT * FROM templates WHERE id=?').get(template_id);
  if (!tpl) return res.status(404).json({ error: 'Template not found' });

  const pageId = uuidv4();
  const sections = JSON.parse(tpl.sections || '[]');
  const theme = JSON.parse(tpl.theme || '{}');

  db.prepare('INSERT INTO pages (id,title,slug) VALUES (?,?,?)').run(pageId, title || tpl.name, slug || tpl.name.toLowerCase().replace(/\s+/g, '-'));

  // Apply sections from template
  const si = db.prepare('INSERT INTO sections (id,page_id,type,content,styles,sort_order) VALUES (?,?,?,?,?,?)');
  const defaultContents = {
    hero: { headline: 'Welcome to Our Website', subheadline: 'We deliver exceptional experiences that drive results', ctaText: 'Get Started', ctaLink: '#contact', alignment: 'center' },
    features: { heading: 'Why Choose Us', items: [
      { icon: '🚀', title: 'Lightning Fast', description: 'Optimized for speed and performance' },
      { icon: '🔒', title: 'Secure', description: 'Enterprise-grade security built in' },
      { icon: '💎', title: 'Premium Quality', description: 'Crafted with attention to every detail' }
    ]},
    counters: { items: [
      { icon: '👥', label: 'Happy Clients', value: '500', suffix: '+' },
      { icon: '⭐', label: 'Projects Done', value: '1200', suffix: '+' },
      { icon: '🏆', label: 'Awards Won', value: '50', suffix: '' },
      { icon: '📅', label: 'Years Experience', value: '10', suffix: '+' }
    ]},
    testimonials: { heading: 'What Our Clients Say', items: [
      { quote: 'Absolutely incredible service. Transformed our business completely.', author: 'Sarah Johnson', role: 'CEO, TechStart', rating: 5 },
      { quote: 'The best investment we made this year. Highly recommended!', author: 'Michael Chen', role: 'Founder, InnovateLab', rating: 5 },
      { quote: 'Professional, fast, and delivered beyond expectations.', author: 'Emily Davis', role: 'Director, GlobalCorp', rating: 5 }
    ]},
    pricing: { heading: 'Simple, Transparent Pricing', plans: [
      { name: 'Starter', price: 29, currency: '$', period: '/mo', features: ['5 Projects', 'Basic Support', '10GB Storage', 'API Access'], highlighted: false },
      { name: 'Professional', price: 79, currency: '$', period: '/mo', features: ['25 Projects', 'Priority Support', '50GB Storage', 'API Access', 'Analytics'], highlighted: true },
      { name: 'Enterprise', price: 199, currency: '$', period: '/mo', features: ['Unlimited', '24/7 Support', '200GB Storage', 'Full API', 'Analytics', 'Custom Integrations'], highlighted: false }
    ]},
    faq: { heading: 'Frequently Asked Questions', items: [
      { question: 'How do I get started?', answer: 'Getting started is easy! Simply sign up for an account and follow our onboarding guide.' },
      { question: 'What payment methods do you accept?', answer: 'We accept all major credit cards, PayPal, and bank transfers.' },
      { question: 'Is there a free trial?', answer: 'Yes, we offer a 14-day free trial with full access to all features.' },
      { question: 'How can I contact support?', answer: 'Our support team is available 24/7 via chat, email, or phone.' }
    ]},
    gallery: { heading: 'Our Work', images: [
      { url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600', caption: 'Project Alpha' },
      { url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600', caption: 'Team Collaboration' },
      { url: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=600', caption: 'Office Space' },
      { url: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=600', caption: 'Business Meeting' }
    ]},
    logos: { heading: 'Trusted by Industry Leaders', items: [
      { name: 'TechCorp', logo: '🏢' }, { name: 'InnovateInc', logo: '💡' },
      { name: 'GlobalTech', logo: '🌍' }, { name: 'FutureLabs', logo: '🔬' },
      { name: 'DataFlow', logo: '📊' }, { name: 'CloudNine', logo: '☁️' }
    ]},
    video_bg: { video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ', video_type: 'youtube', overlay_color: '#000000', overlay_opacity: 0.5 },
    team: { heading: 'Meet Our Team', members: [
      { name: 'Alex Rivera', role: 'CEO & Founder', bio: '10+ years in tech', photo: '' },
      { name: 'Sarah Chen', role: 'CTO', bio: 'Ex-Google engineer', photo: '' },
      { name: 'James Wilson', role: 'Head of Design', bio: 'Award-winning designer', photo: '' }
    ]},
    contact: { heading: 'Get In Touch', fields: ['name', 'email', 'phone', 'message'] },
    cta_banner: { headline: 'Ready to Get Started?', subheadline: 'Join thousands of satisfied customers today.', ctaText: 'Start Free Trial', ctaLink: '#contact', bgGradient: 'linear-gradient(135deg, #3b82f6, #8b5cf6)' },
    footer: { text: '© 2025 Your Company. All rights reserved.', columns: [{ title: 'Product', links: ['Features', 'Pricing', 'API'] }, { title: 'Company', links: ['About', 'Blog', 'Careers'] }, { title: 'Support', links: ['Help', 'Contact', 'Status'] }] }
  };

  sections.forEach(s => {
    const id = uuidv4();
    const content = defaultContents[s.type] || {};
    si.run(id, pageId, s.type, JSON.stringify(content), '{}', s.sort_order);
  });

  // Apply theme
  if (Object.keys(theme).length > 0) {
    db.prepare('INSERT INTO page_themes (id,page_id,name,' +
      'primary_color,secondary_color,accent_color,background_color,text_color,' +
      'heading_font,body_font,heading_weight,body_weight,border_radius,button_style,font_size_base' +
      ') VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(uuidv4(), pageId, tpl.name + ' Theme',
        theme.primary_color || '#3b82f6', theme.secondary_color || '#1e40af', theme.accent_color || '#f59e0b',
        theme.background_color || '#ffffff', theme.text_color || '#1a1a1a',
        theme.heading_font || 'Inter', theme.body_font || 'Inter',
        theme.heading_weight || 700, theme.body_weight || 400,
        theme.border_radius || 8, theme.button_style || 'rounded', theme.font_size_base || 16);
  }

  // Default services
  const svcIns = db.prepare('INSERT INTO services (id,page_id,name,duration_min,price) VALUES (?,?,?,?,?)');
  ['30min Consultation', '1 Hour Session', '2 Hour Workshop'].forEach(name => svcIns.run(uuidv4(), pageId, name, 30, 0));
  const avIns = db.prepare('INSERT INTO availability (id,page_id,day_of_week,start_time,end_time) VALUES (?,?,?,?,?)');
  [1,2,3,4,5].forEach(day => avIns.run(uuidv4(), pageId, day, '09:00', '17:00'));
  db.prepare('INSERT INTO widget_settings (id,page_id) VALUES (?,?)').run(uuidv4(), pageId);
  db.prepare('INSERT INTO custom_code (id,page_id) VALUES (?,?)').run(uuidv4(), pageId);
  db.prepare('INSERT INTO seo_settings (id,page_id) VALUES (?,?)').run(uuidv4(), pageId);

  // Increment download count
  db.prepare('UPDATE templates SET download_count = download_count + 1 WHERE id=?').run(template_id);

  logAudit(req.admin.id, 'page_from_template', `Created page "${title}" from template "${tpl.name}"`);

  res.json({ id: pageId, title, slug, template: tpl.name });
});

// ── 21. Page Themes ──────────────────────────────────────────

app.get('/api/pages/:pageId/theme', auth, (req, res) => {
  const theme = db.prepare('SELECT * FROM page_themes WHERE page_id=? LIMIT 1').get(req.params.pageId);
  res.json(theme || null);
});

app.put('/api/pages/:pageId/theme', auth, (req, res) => {
  const t = req.body;
  const existing = db.prepare('SELECT id FROM page_themes WHERE page_id=? LIMIT 1').get(req.params.pageId);
  if (existing) {
    db.prepare('UPDATE page_themes SET name=?,primary_color=?,secondary_color=?,accent_color=?,' +
      'background_color=?,text_color=?,heading_font=?,body_font=?,heading_weight=?,body_weight=?,' +
      'border_radius=?,button_style=?,font_size_base=?,custom_css=? WHERE page_id=?')
      .run(t.name, t.primary_color, t.secondary_color, t.accent_color, t.background_color, t.text_color,
        t.heading_font, t.body_font, t.heading_weight, t.body_weight, t.border_radius, t.button_style,
        t.font_size_base, t.custom_css || '', req.params.pageId);
  } else {
    db.prepare('INSERT INTO page_themes (id,page_id,name,primary_color,secondary_color,accent_color,' +
      'background_color,text_color,heading_font,body_font,heading_weight,body_weight,' +
      'border_radius,button_style,font_size_base,custom_css) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(uuidv4(), req.params.pageId, t.name, t.primary_color, t.secondary_color, t.accent_color,
        t.background_color, t.text_color, t.heading_font, t.body_font, t.heading_weight, t.body_weight,
        t.border_radius, t.button_style, t.font_size_base, t.custom_css || '');
  }
  logAudit(req.admin.id, 'theme_update', `Updated theme for page ${req.params.pageId}`);
  res.json({ message: 'Theme saved' });
});

app.get('/api/themes/presets', (req, res) => {
  const presets = [
    { id: 'modern-blue', name: 'Modern Blue', primary_color: '#3b82f6', secondary_color: '#1d4ed8', background_color: '#ffffff', text_color: '#1e293b', heading_font: 'Inter', border_radius: 12 },
    { id: 'dark-luxury', name: 'Dark Luxury', primary_color: '#f59e0b', secondary_color: '#d97706', background_color: '#0f172a', text_color: '#f1f5f9', heading_font: 'Playfair Display', border_radius: 4 },
    { id: 'forest-green', name: 'Forest Green', primary_color: '#059669', secondary_color: '#047857', background_color: '#f0fdf4', text_color: '#064e3b', heading_font: 'Lora', border_radius: 16 },
    { id: 'rose-pink', name: 'Rose Pink', primary_color: '#ec4899', secondary_color: '#db2777', background_color: '#fdf2f8', text_color: '#831843', heading_font: 'Poppins', border_radius: 20 },
    { id: 'sunset-orange', name: 'Sunset Orange', primary_color: '#f97316', secondary_color: '#ea580c', background_color: '#fff7ed', text_color: '#431407', heading_font: 'Montserrat', border_radius: 8 },
    { id: 'ocean-teal', name: 'Ocean Teal', primary_color: '#14b8a6', secondary_color: '#0d9488', background_color: '#f0fdfa', text_color: '#134e4a', heading_font: 'Raleway', border_radius: 12 },
    { id: 'royal-purple', name: 'Royal Purple', primary_color: '#8b5cf6', secondary_color: '#7c3aed', background_color: '#faf5ff', text_color: '#2e1065', heading_font: 'Space Grotesk', border_radius: 16 },
    { id: 'mono-minimal', name: 'Mono Minimal', primary_color: '#171717', secondary_color: '#404040', background_color: '#ffffff', text_color: '#171717', heading_font: 'Inter', border_radius: 0 },
    { id: 'warm-earth', name: 'Warm Earth', primary_color: '#92400e', secondary_color: '#78350f', background_color: '#fffbeb', text_color: '#451a03', heading_font: 'Playfair Display', border_radius: 16 },
    { id: 'neon-dark', name: 'Neon Dark', primary_color: '#00ff88', secondary_color: '#00cc6a', background_color: '#0a0a0a', text_color: '#e4e4e7', heading_font: 'Space Grotesk', border_radius: 0 }
  ];
  res.json(presets);
});

// ── 22. Section Animations ───────────────────────────────────

const ANIMATIONS = {
  fadeIn: 'Fade In', fadeInUp: 'Fade In Up', fadeInDown: 'Fade In Down', fadeInLeft: 'Fade In Left', fadeInRight: 'Fade In Right',
  slideUp: 'Slide Up', slideDown: 'Slide Down', slideLeft: 'Slide Left', slideRight: 'Slide Right',
  scaleIn: 'Scale In', scaleOut: 'Scale Out', bounceIn: 'Bounce In', bounceInUp: 'Bounce In Up',
  rotateIn: 'Rotate In', flipInX: 'Flip In X', flipInY: 'Flip In Y',
  blurIn: 'Blur In', zoomIn: 'Zoom In', slideReveal: 'Slide Reveal',
  typewriter: 'Typewriter', counterUp: 'Counter Up', parallax: 'Parallax', glow: 'Glow Pulse'
};

app.get('/api/animations/list', (req, res) => {
  res.json(Object.entries(ANIMATIONS).map(([id, name]) => ({ id, name })));
});

app.get('/api/sections/:sectionId/animations', auth, (req, res) => {
  const anim = db.prepare('SELECT * FROM section_animations WHERE section_id=? LIMIT 1').get(req.params.sectionId);
  res.json(anim || { enter_animation: 'fadeIn', duration_ms: 600, trigger: 'scroll' });
});

app.put('/api/sections/:sectionId/animations', auth, (req, res) => {
  const a = req.body;
  const existing = db.prepare('SELECT id FROM section_animations WHERE section_id=? LIMIT 1').get(req.params.sectionId);
  if (existing) {
    db.prepare('UPDATE section_animations SET enter_animation=?,exit_animation=?,duration_ms=?,delay_ms=?,easing=?,trigger=?,repeat=? WHERE section_id=?')
      .run(a.enter_animation, a.exit_animation, a.duration_ms, a.delay_ms || 0, a.easing, a.trigger, a.repeat ? 1 : 0, req.params.sectionId);
  } else {
    db.prepare('INSERT INTO section_animations (id,section_id,enter_animation,exit_animation,duration_ms,delay_ms,easing,trigger,repeat) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(uuidv4(), req.params.sectionId, a.enter_animation || 'fadeIn', a.exit_animation || 'fadeOut', a.duration_ms || 600, a.delay_ms || 0, a.easing || 'ease-out', a.trigger || 'scroll', a.repeat ? 1 : 0);
  }
  res.json({ message: 'Animation saved' });
});

// ── 23. New Section Types ────────────────────────────────────

// Counters
app.get('/api/pages/:pageId/counters', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM counters WHERE page_id=? ORDER BY sort_order').all(req.params.pageId));
});
app.post('/api/pages/:pageId/counters', auth, (req, res) => {
  const { icon, label, value, suffix, prefix, color, sort_order } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO counters (id,page_id,icon,label,value,suffix,prefix,color,sort_order) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(id, req.params.pageId, icon, label, value, suffix, prefix, color, sort_order || 0);
  res.json({ id });
});
app.put('/api/counters/:id', auth, (req, res) => {
  const { icon, label, value, suffix, prefix, color } = req.body;
  db.prepare('UPDATE counters SET icon=?,label=?,value=?,suffix=?,prefix=?,color=? WHERE id=?')
    .run(icon, label, value, suffix, prefix, color, req.params.id);
  res.json({ message: 'Updated' });
});
app.delete('/api/counters/:id', auth, (req, res) => {
  db.prepare('DELETE FROM counters WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// FAQs
app.get('/api/pages/:pageId/faqs', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM faqs WHERE page_id=? ORDER BY sort_order').all(req.params.pageId));
});
app.post('/api/pages/:pageId/faqs', auth, (req, res) => {
  const { question, answer, sort_order } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO faqs (id,page_id,question,answer,sort_order) VALUES (?,?,?,?,?)').run(id, req.params.pageId, question, answer, sort_order || 0);
  res.json({ id });
});
app.put('/api/faqs/:id', auth, (req, res) => {
  db.prepare('UPDATE faqs SET question=?,answer=? WHERE id=?').run(req.body.question, req.body.answer, req.params.id);
  res.json({ message: 'Updated' });
});
app.delete('/api/faqs/:id', auth, (req, res) => {
  db.prepare('DELETE FROM faqs WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Pricing Plans
app.get('/api/pages/:pageId/pricing', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM pricing_plans WHERE page_id=? ORDER BY sort_order').all(req.params.pageId));
});
app.post('/api/pages/:pageId/pricing', auth, (req, res) => {
  const { name, price, currency, period, description, features, cta_text, cta_link, highlighted, color, sort_order } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO pricing_plans (id,page_id,name,price,currency,period,description,features,cta_text,cta_link,highlighted,color,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, req.params.pageId, name, price, currency || '$', period || '/mo', description, JSON.stringify(features || []), cta_text || 'Get Started', cta_link || '#', highlighted ? 1 : 0, color || '#3b82f6', sort_order || 0);
  res.json({ id });
});
app.put('/api/pricing/:id', auth, (req, res) => {
  db.prepare('UPDATE pricing_plans SET name=?,price=?,currency=?,period=?,description=?,features=?,cta_text=?,cta_link=?,highlighted=?,color=? WHERE id=?')
    .run(req.body.name, req.body.price, req.body.currency, req.body.period, req.body.description, JSON.stringify(req.body.features || []), req.body.cta_text, req.body.cta_link, req.body.highlighted ? 1 : 0, req.body.color, req.params.id);
  res.json({ message: 'Updated' });
});
app.delete('/api/pricing/:id', auth, (req, res) => {
  db.prepare('DELETE FROM pricing_plans WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Gallery
app.get('/api/pages/:pageId/gallery', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM galleries WHERE page_id=? ORDER BY sort_order').all(req.params.pageId));
});
app.post('/api/pages/:pageId/gallery', auth, (req, res) => {
  const { image_url, caption, alt_text, sort_order } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO galleries (id,page_id,image_url,caption,alt_text,sort_order) VALUES (?,?,?,?,?,?)').run(id, req.params.pageId, image_url, caption, alt_text, sort_order || 0);
  res.json({ id });
});
app.put('/api/gallery/:id', auth, (req, res) => {
  db.prepare('UPDATE galleries SET image_url=?,caption=?,alt_text=? WHERE id=?').run(req.body.image_url, req.body.caption, req.body.alt_text, req.params.id);
  res.json({ message: 'Updated' });
});
app.delete('/api/gallery/:id', auth, (req, res) => {
  db.prepare('DELETE FROM galleries WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Testimonials (enhanced)
app.get('/api/pages/:pageId/testimonials', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM testimonials WHERE page_id=? ORDER BY sort_order').all(req.params.pageId));
});
app.post('/api/pages/:pageId/testimonials', auth, (req, res) => {
  const { quote, author_name, author_role, author_company, author_photo, rating, sort_order } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO testimonials (id,page_id,quote,author_name,author_role,author_company,author_photo,rating,sort_order) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(id, req.params.pageId, quote, author_name, author_role, author_company, author_photo, rating || 5, sort_order || 0);
  res.json({ id });
});
app.put('/api/testimonials/:id', auth, (req, res) => {
  db.prepare('UPDATE testimonials SET quote=?,author_name=?,author_role=?,author_company=?,author_photo=?,rating=? WHERE id=?')
    .run(req.body.quote, req.body.author_name, req.body.author_role, req.body.author_company, req.body.author_photo, req.body.rating, req.params.id);
  res.json({ message: 'Updated' });
});
app.delete('/api/testimonials/:id', auth, (req, res) => {
  db.prepare('DELETE FROM testimonials WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Team Members
app.get('/api/pages/:pageId/team', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM team_members WHERE page_id=? ORDER BY sort_order').all(req.params.pageId));
});
app.post('/api/pages/:pageId/team', auth, (req, res) => {
  const { name, role, bio, photo_url, email, social_links, sort_order } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO team_members (id,page_id,name,role,bio,photo_url,email,social_links,sort_order) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(id, req.params.pageId, name, role, bio, photo_url, email, JSON.stringify(social_links || {}), sort_order || 0);
  res.json({ id });
});
app.put('/api/team/:id', auth, (req, res) => {
  db.prepare('UPDATE team_members SET name=?,role=?,bio=?,photo_url=?,email=?,social_links=? WHERE id=?')
    .run(req.body.name, req.body.role, req.body.bio, req.body.photo_url, req.body.email, JSON.stringify(req.body.social_links || {}), req.params.id);
  res.json({ message: 'Updated' });
});
app.delete('/api/team/:id', auth, (req, res) => {
  db.prepare('DELETE FROM team_members WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Video sections
app.get('/api/sections/:sectionId/video', auth, (req, res) => {
  const v = db.prepare('SELECT * FROM video_sections WHERE section_id=? LIMIT 1').get(req.params.sectionId);
  res.json(v || null);
});
app.put('/api/sections/:sectionId/video', auth, (req, res) => {
  const v = req.body;
  const existing = db.prepare('SELECT id FROM video_sections WHERE section_id=? LIMIT 1').get(req.params.sectionId);
  if (existing) {
    db.prepare('UPDATE video_sections SET video_url=?,video_type=?,autoplay=?,muted=?,controls=?,loop=?,poster_url=?,overlay_color=?,overlay_opacity=? WHERE section_id=?')
      .run(v.video_url, v.video_type, v.autoplay ? 1 : 0, v.muted ? 1 : 0, v.controls ? 1 : 0, v.loop ? 1 : 0, v.poster_url, v.overlay_color, v.overlay_opacity, req.params.sectionId);
  } else {
    db.prepare('INSERT INTO video_sections (id,section_id,video_url,video_type,autoplay,muted,controls,loop,poster_url,overlay_color,overlay_opacity) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(uuidv4(), req.params.sectionId, v.video_url, v.video_type, v.autoplay ? 1 : 0, v.muted ? 1 : 0, v.controls ? 1 : 0, v.loop ? 1 : 0, v.poster_url, v.overlay_color, v.overlay_opacity);
  }
  res.json({ message: 'Video settings saved' });
});

// Countdown sections
app.get('/api/sections/:sectionId/countdown', auth, (req, res) => {
  const c = db.prepare('SELECT * FROM countdown_sections WHERE section_id=? LIMIT 1').get(req.params.sectionId);
  res.json(c || null);
});
app.put('/api/sections/:sectionId/countdown', auth, (req, res) => {
  const c = req.body;
  const existing = db.prepare('SELECT id FROM countdown_sections WHERE section_id=? LIMIT 1').get(req.params.sectionId);
  if (existing) {
    db.prepare('UPDATE countdown_sections SET target_date=?,title=?,subtitle=?,show_days=?,show_hours=?,show_minutes=?,show_seconds=?,ended_message=?,color=? WHERE section_id=?')
      .run(c.target_date, c.title, c.subtitle, c.show_days, c.show_hours, c.show_minutes, c.show_seconds, c.ended_message, c.color, req.params.sectionId);
  } else {
    db.prepare('INSERT INTO countdown_sections (id,section_id,target_date,title,subtitle,show_days,show_hours,show_minutes,show_seconds,ended_message,color) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(uuidv4(), req.params.sectionId, c.target_date, c.title, c.subtitle, c.show_days, c.show_hours, c.show_minutes, c.show_seconds, c.ended_message, c.color);
  }
  res.json({ message: 'Countdown saved' });
});

// Popups
app.get('/api/pages/:pageId/popups', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM popups WHERE page_id=?').all(req.params.pageId));
});
app.post('/api/pages/:pageId/popups', auth, (req, res) => {
  const { title, content, image_url, cta_text, cta_link, trigger_type, trigger_value, trigger_unit, show_once, active } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO popups (id,page_id,title,content,image_url,cta_text,cta_link,trigger_type,trigger_value,trigger_unit,show_once,active) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, req.params.pageId, title, content, image_url, cta_text || 'Close', cta_link || '#', trigger_type || 'time', trigger_value || 5, trigger_unit || 'seconds', show_once ? 1 : 0, active ? 1 : 0);
  res.json({ id });
});
app.put('/api/popups/:id', auth, (req, res) => {
  db.prepare('UPDATE popups SET title=?,content=?,image_url=?,cta_text=?,cta_link=?,trigger_type=?,trigger_value=?,trigger_unit=?,show_once=?,active=? WHERE id=?')
    .run(req.body.title, req.body.content, req.body.image_url, req.body.cta_text, req.body.cta_link, req.body.trigger_type, req.body.trigger_value, req.body.trigger_unit, req.body.show_once ? 1 : 0, req.body.active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});
app.delete('/api/popups/:id', auth, (req, res) => {
  db.prepare('DELETE FROM popups WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Custom Code
app.get('/api/pages/:pageId/custom-code', auth, (req, res) => {
  const cc = db.prepare('SELECT * FROM custom_code WHERE page_id=? LIMIT 1').get(req.params.pageId);
  res.json(cc || null);
});
app.put('/api/pages/:pageId/custom-code', auth, (req, res) => {
  const { custom_css, custom_js, header_code, footer_code } = req.body;
  const existing = db.prepare('SELECT id FROM custom_code WHERE page_id=? LIMIT 1').get(req.params.pageId);
  if (existing) {
    db.prepare('UPDATE custom_code SET custom_css=?,custom_js=?,header_code=?,footer_code=? WHERE page_id=?')
      .run(custom_css || '', custom_js || '', header_code || '', footer_code || '', req.params.pageId);
  } else {
    db.prepare('INSERT INTO custom_code (id,page_id,custom_css,custom_js,header_code,footer_code) VALUES (?,?,?,?,?,?)')
      .run(uuidv4(), req.params.pageId, custom_css || '', custom_js || '', header_code || '', footer_code || '');
  }
  res.json({ message: 'Custom code saved' });
});

// SEO Settings
app.get('/api/pages/:pageId/seo', auth, (req, res) => {
  const seo = db.prepare('SELECT * FROM seo_settings WHERE page_id=? LIMIT 1').get(req.params.pageId);
  res.json(seo || null);
});
app.put('/api/pages/:pageId/seo', auth, (req, res) => {
  const s = req.body;
  const existing = db.prepare('SELECT id FROM seo_settings WHERE page_id=? LIMIT 1').get(req.params.pageId);
  if (existing) {
    db.prepare('UPDATE seo_settings SET meta_title=?,meta_description=?,meta_keywords=?,og_image=?,canonical_url=?,robots_txt=?,schema_markup=? WHERE page_id=?')
      .run(s.meta_title, s.meta_description, s.meta_keywords, s.og_image, s.canonical_url, s.robots_txt, s.schema_markup || '', req.params.pageId);
  } else {
    db.prepare('INSERT INTO seo_settings (id,page_id,meta_title,meta_description,meta_keywords,og_image,canonical_url,robots_txt,schema_markup) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(uuidv4(), req.params.pageId, s.meta_title, s.meta_description, s.meta_keywords, s.og_image, s.canonical_url, s.robots_txt || 'index,follow', s.schema_markup || '');
  }
  res.json({ message: 'SEO settings saved' });
});

// Media Library
app.get('/api/media', auth, (req, res) => {
  const { pageId, category, search } = req.query;
  let sql = 'SELECT * FROM media WHERE 1=1', params = [];
  if (pageId) { sql += ' AND page_id=?'; params.push(pageId); }
  if (category) { sql += ' AND category=?'; params.push(category); }
  if (search) { sql += ' AND original_name LIKE ?'; params.push('%' + search + '%'); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});
app.delete('/api/media/:id', auth, (req, res) => {
  db.prepare('DELETE FROM media WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Form Builder
app.get('/api/pages/:pageId/form-fields', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM form_fields WHERE page_id=? ORDER BY sort_order').all(req.params.pageId));
});
app.post('/api/pages/:pageId/form-fields', auth, (req, res) => {
  const { label, field_type, placeholder, required, options, sort_order } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO form_fields (id,page_id,label,field_type,placeholder,required,options,sort_order) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, req.params.pageId, label, field_type || 'text', placeholder, required ? 1 : 0, JSON.stringify(options || []), sort_order || 0);
  res.json({ id });
});
app.put('/api/form-fields/:id', auth, (req, res) => {
  db.prepare('UPDATE form_fields SET label=?,field_type=?,placeholder=?,required=?,options=? WHERE id=?')
    .run(req.body.label, req.body.field_type, req.body.placeholder, req.body.required ? 1 : 0, JSON.stringify(req.body.options || []), req.params.id);
  res.json({ message: 'Updated' });
});
app.delete('/api/form-fields/:id', auth, (req, res) => {
  db.prepare('DELETE FROM form_fields WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── 20. Health Check ─────────────────────────────────────────

app.get('/api/health', (req, res) => {
  let database = 'unavailable';
  try {
    if (db.prepare('SELECT 1 AS ready').get().ready === 1) database = 'connected';
  } catch { /* Report unavailable without disclosing driver internals. */ }
  res.set('Cache-Control', 'no-store').json({
    status: database !== 'connected' ? 'degraded' : 'ok',
    database, uptime: Math.floor(process.uptime()), timestamp: new Date().toISOString()
  });
});

// ── 21. Public Page Renderer ─────────────────────────────────

app.get('/:slug', async (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE slug=? AND is_published=1').get(req.params.slug);
  if (!page) return res.status(404).send('Page not found');

  const sections = db.prepare('SELECT * FROM sections WHERE page_id=? AND visible=1 ORDER BY sort_order').all(page.id);
  const services = db.prepare('SELECT * FROM services WHERE page_id=? AND active=1 ORDER BY sort_order').all(page.id);
  const widget   = db.prepare('SELECT * FROM widget_settings WHERE page_id=? LIMIT 1').get(page.id);
  const theme    = db.prepare('SELECT * FROM page_themes WHERE page_id=? LIMIT 1').get(page.id);
  const customCode = db.prepare('SELECT * FROM custom_code WHERE page_id=? LIMIT 1').get(page.id);
  const seo      = db.prepare('SELECT * FROM seo_settings WHERE page_id=? LIMIT 1').get(page.id);
  const popups   = db.prepare('SELECT * FROM popups WHERE page_id=? AND active=1').all(page.id);

  const html = generateLandingPage(page, sections, services, widget, theme, customCode, seo, popups);
  res.send(html);
});

// ── Static files (frontend build) ────────────────────────────
app.use(express.static(path.join(APP_DIR, '..', 'frontend', 'build')));
app.get('*', (req, res) => {
  res.sendFile(path.join(APP_DIR, '..', 'frontend', 'build', 'index.html'));
});

// ── Landing Page HTML Generator ──────────────────────────────
function generateLandingPage(page, sections, services, widget, theme, customCode, seo, popups) {
  const T = theme || {};
  const primaryColor    = T.primary_color || widget?.color || '#3b82f6';
  const secondaryColor  = T.secondary_color || '#1e40af';
  const accentColor     = T.accent_color || '#f59e0b';
  const bgColor         = T.background_color || '#ffffff';
  const textColor       = T.text_color || '#1a1a1a';
  const headingFont     = T.heading_font || 'Inter';
  const bodyFont        = T.body_font || 'Inter';
  const borderRadius    = T.border_radius ?? 8;
  const buttonStyle     = T.button_style || 'rounded';
  const greeting        = widget?.greeting || 'Hi! How can we help you?';
  const position        = widget?.position || 'bottom-right';

  const btnRadius = buttonStyle === 'pill' ? '9999px' : buttonStyle === 'sharp' ? '0' : (borderRadius * 2) + 'px';
  const cardRadius = borderRadius + 'px';
  const btnPadding = buttonStyle === 'pill' ? '14px 32px' : '12px 28px';

  // Build sections HTML with animations
  const sectionsHtml = sections.map((s, i) => {
    const anim = db.prepare('SELECT * FROM section_animations WHERE section_id=? LIMIT 1').get(s.id);
    return renderSection(s, services, primaryColor, secondaryColor, accentColor, anim, i * 100, T);
  }).join('\n');

  // Fetch dynamic data
  const counters   = db.prepare('SELECT * FROM counters WHERE page_id=? ORDER BY sort_order').all(page.id);
  const faqs       = db.prepare('SELECT * FROM faqs WHERE page_id=? ORDER BY sort_order').all(page.id);
  const pricing    = db.prepare('SELECT * FROM pricing_plans WHERE page_id=? ORDER BY sort_order').all(page.id);
  const gallery    = db.prepare('SELECT * FROM galleries WHERE page_id=? ORDER BY sort_order').all(page.id);
  const testEnhanced = db.prepare('SELECT * FROM testimonials WHERE page_id=? ORDER BY sort_order').all(page.id);
  const team       = db.prepare('SELECT * FROM team_members WHERE page_id=? ORDER BY sort_order').all(page.id);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${seo?.meta_title || page.title}</title>
<meta name="description" content="${seo?.meta_description || page.title}">
<meta name="keywords" content="${seo?.meta_keywords || ''}">
<meta property="og:title" content="${seo?.meta_title || page.title}">
<meta property="og:description" content="${seo?.meta_description || ''}">
${seo?.og_image ? `<meta property="og:image" content="${seo.og_image}">` : ''}
${seo?.canonical_url ? `<link rel="canonical" href="${seo.canonical_url}">` : ''}
${customCode?.header_code || ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${headingFont.replace(/ /g, '+')}:wght@400;600;700;800&family=${bodyFont.replace(/ /g, '+')}:wght@300;400;500;600;700&display=swap" rel="stylesheet">

<style>
:root {
  --primary: ${primaryColor};
  --secondary: ${secondaryColor};
  --accent: ${accentColor};
  --bg: ${bgColor};
  --text: ${textColor};
  --radius: ${borderRadius}px;
  --card-radius: ${cardRadius};
  --btn-radius: ${btnRadius};
  --btn-padding: ${btnPadding};
  --heading-font: '${headingFont}', sans-serif;
  --body-font: '${bodyFont}', sans-serif;
}
* { margin:0; padding:0; box-sizing:border-box; }
html { scroll-behavior: smooth; }
body {
  font-family: var(--body-font);
  font-size: ${T.font_size_base || 16}px;
  font-weight: ${T.body_weight || 400};
  line-height: 1.6;
  color: var(--text);
  background: var(--bg);
  -webkit-font-smoothing: antialiased;
}
h1,h2,h3,h4,h5,h6 { font-family: var(--heading-font); font-weight: ${T.heading_weight || 700}; line-height: 1.2; color: var(--text); }
a { color: var(--primary); text-decoration: none; transition: 0.2s; }
a:hover { opacity: 0.8; }

.container { max-width:1200px; margin:0 auto; padding:0 24px; }

.btn {
  display: inline-flex; align-items: center; gap: 8px;
  padding: var(--btn-padding);
  border-radius: var(--btn-radius);
  font-family: var(--heading-font);
  font-size: 1rem; font-weight: 600;
  cursor: pointer; border: 2px solid transparent;
  text-decoration: none; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.btn-primary { background: var(--primary); color: #fff; box-shadow: 0 4px 14px rgba(59,130,246,0.3); }
.btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(59,130,246,0.4); opacity: 1; }
.btn-secondary { background: var(--secondary); color: #fff; }
.btn-outline { background: transparent; color: var(--primary); border-color: var(--primary); }
.btn-outline:hover { background: var(--primary); color: #fff; opacity: 1; }
.btn-accent { background: var(--accent); color: #fff; }

section { padding: 80px 0; position: relative; overflow: hidden; }
section.bg-alt { background: rgba(0,0,0,0.02); }

/* Navigation */
.nav { position: sticky; top: 0; backdrop-filter: blur(12px); background: rgba(255,255,255,0.85); z-index: 100; border-bottom: 1px solid rgba(0,0,0,0.06); padding: 16px 0; }
.nav .container { display: flex; justify-content: space-between; align-items: center; }
.nav-logo { font-family: var(--heading-font); font-size: 1.5rem; font-weight: 800; color: var(--primary); letter-spacing: -0.02em; }

/* HERO */
.hero { padding: 120px 0 100px; }
.hero-wrap { max-width: 800px; margin: 0 auto; text-align: center; }
.hero h1 { font-size: clamp(2.5rem, 5vw, 4.5rem); margin-bottom: 20px; letter-spacing: -0.02em; background: linear-gradient(135deg, var(--primary), var(--secondary)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
.hero p { font-size: 1.25rem; color: rgba(0,0,0,0.6); margin-bottom: 32px; max-width: 600px; margin-left: auto; margin-right: auto; }
.hero-actions { display: flex; gap: 16px; justify-content: center; flex-wrap: wrap; }
.hero-bg { position: absolute; top: 0; left: 0; right: 0; height: 100%; background: radial-gradient(circle at 30% 20%, var(--primary) 0%, transparent 50%), radial-gradient(circle at 70% 80%, var(--accent) 0%, transparent 50%); opacity: 0.05; pointer-events: none; }

/* Features grid */
.features-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 30px; }
.feature-card {
  background: var(--bg);
  border: 1px solid rgba(0,0,0,0.06);
  border-radius: var(--card-radius);
  padding: 32px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.feature-card:hover { transform: translateY(-4px); box-shadow: 0 20px 40px rgba(0,0,0,0.08); border-color: var(--primary); }
.feature-icon { width: 56px; height: 56px; background: linear-gradient(135deg, var(--primary), var(--secondary)); border-radius: var(--radius); display: flex; align-items: center; justify-content: center; margin-bottom: 20px; font-size: 1.5rem; box-shadow: 0 8px 20px rgba(59,130,246,0.3); }
.feature-card h3 { font-size: 1.25rem; margin-bottom: 8px; }
.feature-card p { color: rgba(0,0,0,0.6); }

/* Section headings */
.section-heading { text-align: center; margin-bottom: 50px; }
.section-heading h2 { font-size: clamp(2rem, 4vw, 3rem); margin-bottom: 12px; letter-spacing: -0.02em; }
.section-heading p { font-size: 1.1rem; color: rgba(0,0,0,0.6); max-width: 600px; margin: 0 auto; }

/* Stats/Counters */
.counters { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 30px; text-align: center; }
.counter-item { padding: 30px; background: var(--bg); border-radius: var(--card-radius); border: 1px solid rgba(0,0,0,0.06); transition: 0.3s; }
.counter-item:hover { border-color: var(--primary); transform: translateY(-3px); }
.counter-icon { font-size: 2.5rem; margin-bottom: 12px; }
.counter-value { font-family: var(--heading-font); font-size: 2.5rem; font-weight: 800; color: var(--primary); margin-bottom: 4px; }
.counter-label { font-size: 0.9rem; color: rgba(0,0,0,0.6); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 500; }

/* Testimonials */
.testimonials-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 24px; }
.testimonial-card { background: var(--bg); padding: 32px; border-radius: var(--card-radius); border: 1px solid rgba(0,0,0,0.06); position: relative; transition: 0.3s; }
.testimonial-card:hover { box-shadow: 0 10px 30px rgba(0,0,0,0.06); }
.testimonial-quote { font-size: 1.1rem; line-height: 1.7; margin-bottom: 20px; font-style: italic; color: rgba(0,0,0,0.8); }
.testimonial-author { display: flex; align-items: center; gap: 12px; }
.testimonial-avatar { width: 48px; height: 48px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), var(--accent)); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 1.2rem; }
.testimonial-name { font-weight: 600; }
.testimonial-role { font-size: 0.85rem; color: rgba(0,0,0,0.5); }
.testimonial-stars { color: #fbbf24; margin-bottom: 12px; font-size: 1rem; }

/* Pricing */
.pricing-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; max-width: 1100px; margin: 0 auto; }
.pricing-card { background: var(--bg); border: 1px solid rgba(0,0,0,0.06); border-radius: var(--card-radius); padding: 32px; transition: all 0.3s; position: relative; }
.pricing-card.highlighted { border-color: var(--primary); transform: scale(1.05); box-shadow: 0 20px 50px rgba(59,130,246,0.15); }
.pricing-card.highlighted::before { content: 'Most Popular'; position: absolute; top: -12px; left: 50%; transform: translateX(-50%); background: var(--primary); color: #fff; padding: 4px 16px; border-radius: 999px; font-size: 0.75rem; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; }
.pricing-name { font-size: 1.1rem; font-weight: 600; color: rgba(0,0,0,0.6); margin-bottom: 12px; }
.pricing-amount { font-family: var(--heading-font); font-size: 3rem; font-weight: 800; margin-bottom: 4px; }
.pricing-amount .currency { font-size: 1.5rem; vertical-align: top; }
.pricing-amount .period { font-size: 1rem; font-weight: 400; color: rgba(0,0,0,0.5); }
.pricing-desc { color: rgba(0,0,0,0.6); margin-bottom: 24px; }
.pricing-features { list-style: none; margin-bottom: 24px; }
.pricing-features li { padding: 8px 0; padding-left: 24px; position: relative; }
.pricing-features li::before { content: '✓'; position: absolute; left: 0; color: var(--primary); font-weight: 700; }

/* FAQ */
.faq-list { max-width: 700px; margin: 0 auto; }
.faq-item { background: var(--bg); border: 1px solid rgba(0,0,0,0.06); border-radius: var(--card-radius); margin-bottom: 12px; overflow: hidden; transition: 0.2s; }
.faq-question { padding: 20px 24px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; font-weight: 600; }
.faq-question::after { content: '+'; font-size: 1.5rem; color: var(--primary); transition: 0.3s; }
.faq-item.open .faq-question::after { transform: rotate(45deg); }
.faq-answer { max-height: 0; overflow: hidden; transition: max-height 0.3s; color: rgba(0,0,0,0.6); }
.faq-item.open .faq-answer { max-height: 300px; }
.faq-answer-inner { padding: 0 24px 20px; }

/* Gallery */
.gallery-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.gallery-item { position: relative; aspect-ratio: 1; border-radius: var(--card-radius); overflow: hidden; cursor: pointer; }
.gallery-item img { width: 100%; height: 100%; object-fit: cover; transition: 0.5s; }
.gallery-item:hover img { transform: scale(1.1); }
.gallery-item .caption { position: absolute; bottom: 0; left: 0; right: 0; padding: 16px; background: linear-gradient(transparent, rgba(0,0,0,0.8)); color: #fff; font-size: 0.9rem; opacity: 0; transition: 0.3s; }
.gallery-item:hover .caption { opacity: 1; }

/* Team */
.team-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 30px; }
.team-card { text-align: center; }
.team-photo { width: 120px; height: 120px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), var(--accent)); margin: 0 auto 16px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 2.5rem; font-weight: 700; }
.team-name { font-size: 1.1rem; font-weight: 600; margin-bottom: 4px; }
.team-role { color: var(--primary); font-size: 0.9rem; margin-bottom: 8px; }
.team-bio { color: rgba(0,0,0,0.6); font-size: 0.9rem; }

/* Logos */
.logos-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 30px; align-items: center; opacity: 0.6; }
.logo-item { font-size: 2rem; text-align: center; padding: 20px; transition: 0.3s; }
.logo-item:hover { opacity: 1; transform: scale(1.1); }

/* CTA Banner */
.cta-banner { background: linear-gradient(135deg, var(--primary), var(--secondary)); padding: 80px 40px; border-radius: var(--card-radius); text-align: center; color: #fff; max-width: 1100px; margin: 0 auto; }
.cta-banner h2 { color: #fff; font-size: 2.5rem; margin-bottom: 16px; }
.cta-banner p { font-size: 1.2rem; opacity: 0.9; margin-bottom: 32px; max-width: 600px; margin-left: auto; margin-right: auto; }
.cta-banner .btn { background: #fff; color: var(--primary); }
.cta-banner .btn:hover { background: var(--bg); }

/* Contact */
.contact-form { max-width: 600px; margin: 0 auto; }
.form-group { margin-bottom: 20px; }
.form-group label { display: block; margin-bottom: 6px; font-weight: 500; font-size: 0.9rem; }
.form-group input, .form-group textarea, .form-group select { width: 100%; padding: 14px; border: 1px solid rgba(0,0,0,0.1); border-radius: var(--card-radius); font-size: 1rem; font-family: var(--body-font); transition: 0.2s; background: var(--bg); color: var(--text); }
.form-group input:focus, .form-group textarea:focus, .form-group select:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }

/* Video section */
.video-section { position: relative; padding: 100px 0; overflow: hidden; }
.video-bg { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; }
.video-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; z-index: 1; }
.video-content { position: relative; z-index: 2; text-align: center; color: #fff; }

/* Countdown */
.countdown-grid { display: flex; justify-content: center; gap: 16px; flex-wrap: wrap; }
.countdown-item { background: rgba(0,0,0,0.04); border-radius: var(--card-radius); padding: 24px; min-width: 100px; text-align: center; }
.countdown-value { font-family: var(--heading-font); font-size: 3rem; font-weight: 800; color: var(--primary); }
.countdown-label { font-size: 0.85rem; color: rgba(0,0,0,0.5); text-transform: uppercase; letter-spacing: 0.05em; margin-top: 4px; }

/* Footer */
footer { background: rgba(0,0,0,0.04); padding: 60px 0 30px; }
.footer-grid { display: grid; grid-template-columns: 2fr repeat(3, 1fr); gap: 40px; margin-bottom: 40px; }
.footer-col h4 { margin-bottom: 16px; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.05em; }
.footer-col a { color: rgba(0,0,0,0.6); display: block; padding: 4px 0; }
.footer-col a:hover { color: var(--primary); }
.footer-bottom { text-align: center; padding-top: 30px; border-top: 1px solid rgba(0,0,0,0.06); color: rgba(0,0,0,0.5); font-size: 0.9rem; }

/* Animations */
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fadeInDown { from { opacity: 0; transform: translateY(-30px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fadeInLeft { from { opacity: 0; transform: translateX(-30px); } to { opacity: 1; transform: translateX(0); } }
@keyframes fadeInRight { from { opacity: 0; transform: translateX(30px); } to { opacity: 1; transform: translateX(0); } }
@keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
@keyframes slideDown { from { transform: translateY(-100%); } to { transform: translateY(0); } }
@keyframes scaleIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
@keyframes bounceIn { 0% { opacity: 0; transform: scale(0.3); } 50% { opacity: 1; transform: scale(1.05); } 100% { transform: scale(1); } }
@keyframes bounceInUp { 0% { opacity: 0; transform: translateY(100px); } 60% { opacity: 1; transform: translateY(-20px); } 100% { transform: translateY(0); } }
@keyframes rotateIn { from { opacity: 0; transform: rotate(-180deg); } to { opacity: 1; transform: rotate(0); } }
@keyframes blurIn { from { opacity: 0; filter: blur(20px); } to { opacity: 1; filter: blur(0); } }
@keyframes zoomIn { from { opacity: 0; transform: scale(0.5); } to { opacity: 1; transform: scale(1); } }
@keyframes glow { 0%, 100% { box-shadow: 0 0 20px var(--primary); } 50% { box-shadow: 0 0 40px var(--primary), 0 0 60px var(--accent); } }
@keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }

.animate-on-scroll { opacity: 0; transition: 0.1s; }
.animate-on-scroll.animated { animation-fill-mode: both; }

[data-anim="fadeIn"] { animation: fadeIn var(--dur, 600ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="fadeInUp"] { animation: fadeInUp var(--dur, 600ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="fadeInDown"] { animation: fadeInDown var(--dur, 600ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="fadeInLeft"] { animation: fadeInLeft var(--dur, 600ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="fadeInRight"] { animation: fadeInRight var(--dur, 600ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="slideUp"] { animation: slideUp var(--dur, 600ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="slideDown"] { animation: slideDown var(--dur, 600ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="scaleIn"] { animation: scaleIn var(--dur, 600ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="bounceIn"] { animation: bounceIn var(--dur, 800ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="bounceInUp"] { animation: bounceInUp var(--dur, 800ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="rotateIn"] { animation: rotateIn var(--dur, 800ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="blurIn"] { animation: blurIn var(--dur, 800ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="zoomIn"] { animation: zoomIn var(--dur, 600ms) var(--ease, ease-out) var(--del, 0ms) both; }
[data-anim="glow"] { animation: glow 2s ease-in-out infinite; }

/* Chat Widget */
.chat-launcher { position: fixed; ${position === 'bottom-left' ? 'left:20px' : 'right:20px'}; bottom: 20px; width: 64px; height: 64px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), var(--secondary)); color: #fff; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 10px 30px rgba(0,0,0,0.2); z-index: 9999; font-size: 28px; transition: 0.3s; }
.chat-launcher:hover { transform: scale(1.1); }
.chat-launcher.pulse { animation: pulse 2s infinite; }
.chat-panel { position: fixed; ${position === 'bottom-left' ? 'left:20px' : 'right:20px'}; bottom: 96px; width: 380px; max-width: calc(100vw - 40px); height: 540px; max-height: calc(100vh - 120px); background: var(--bg); border-radius: 20px; box-shadow: 0 20px 60px rgba(0,0,0,0.15); display: none; flex-direction: column; overflow: hidden; z-index: 9999; animation: scaleIn 0.3s ease-out; }
.chat-panel.open { display: flex; }
.chat-header { padding: 20px; background: linear-gradient(135deg, var(--primary), var(--secondary)); color: #fff; font-weight: 600; }
.chat-messages { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 12px; background: #f9fafb; }
.chat-bubble { max-width: 75%; padding: 10px 14px; border-radius: 16px; font-size: 0.9rem; }
.chat-bubble.visitor { background: #f3f4f6; align-self: flex-end; border-bottom-right-radius: 4px; }
.chat-bubble.agent { background: linear-gradient(135deg, var(--primary), var(--secondary)); color: #fff; align-self: flex-start; border-bottom-left-radius: 4px; }
.chat-bubble.system { background: transparent; align-self: center; font-size: 0.8rem; color: #6b7280; }
.chat-input-area { padding: 16px; border-top: 1px solid rgba(0,0,0,0.06); display: flex; gap: 8px; background: var(--bg); }
.chat-input { flex: 1; padding: 10px 14px; border: 1px solid rgba(0,0,0,0.1); border-radius: 999px; outline: none; font-family: var(--body-font); }
.chat-send { background: var(--primary); color: #fff; border: none; border-radius: 50%; width: 40px; height: 40px; cursor: pointer; }

/* Popup */
.popup-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.6); display: none; align-items: center; justify-content: center; z-index: 10000; backdrop-filter: blur(4px); }
.popup-overlay.show { display: flex; animation: fadeIn 0.3s; }
.popup-box { background: var(--bg); border-radius: 20px; padding: 40px; max-width: 500px; width: 90%; position: relative; animation: scaleIn 0.3s; }
.popup-close { position: absolute; top: 12px; right: 12px; background: none; border: none; font-size: 24px; cursor: pointer; color: rgba(0,0,0,0.4); }

/* Responsive */
@media (max-width: 768px) {
  .container { padding: 0 16px; }
  section { padding: 60px 0; }
  .hero { padding: 80px 0 60px; }
  .footer-grid { grid-template-columns: 1fr 1fr; gap: 24px; }
  .features-grid, .testimonials-grid, .pricing-grid, .team-grid { grid-template-columns: 1fr; }
  .pricing-card.highlighted { transform: none; }
}
${customCode?.custom_css || ''}
</style>
</head>
<body>
<nav class="nav">
  <div class="container">
    <div class="nav-logo">${page.title}</div>
    <div><a href="#contact" class="btn btn-primary">Book Now</a></div>
  </div>
</nav>
${sectionsHtml}
${renderPopups(popups || [], primaryColor)}
<!-- Chat Widget -->
<div class="chat-launcher ${widget?.auto_open ? 'pulse' : ''}" onclick="toggleChat()">💬</div>
<div class="chat-panel" id="chat-panel">
  <div class="chat-header">💬 ${greeting}</div>
  <div class="chat-messages" id="chat-messages"></div>
  <div class="chat-input-area">
    <input class="chat-input" id="chat-input" placeholder="Type a message..." onkeydown="if(event.key==='Enter')sendMessage()">
    <button class="chat-send" onclick="sendMessage()">➤</button>
  </div>
</div>

${renderCountdownScript()}
${renderCounterScript(counters)}

<script>
(function(){
  var ws, chatId = null, chatOpen = false;
  try { ws = new WebSocket('${wsProto()}://' + window.location.host + '/ws'); }
  catch(e) { console.error('WS error:', e); return; }

  ${widget?.auto_open ? 'setTimeout(function(){toggleChat();}, 2000);' : ''}

  window.toggleChat = function(){
    chatOpen = !chatOpen;
    document.getElementById('chat-panel').classList.toggle('open', chatOpen);
  };

  window.sendMessage = function(){
    var input = document.getElementById('chat-input');
    var text = input.value.trim(); if(!text) return;
    if(!chatId){ startChat(); return; }
    ws.send(JSON.stringify({type:'chat_message',chatId:chatId,message:text,pageId:'${page.id}'}));
    addBubble(text, 'visitor');
    input.value = '';
  };

  window.startChat = function(){
    var name = '', email = '';
    ${widget?.collect_name ? 'name = prompt("Your name:") || "Visitor";' : ''}
    ${widget?.collect_email ? 'email = prompt("Your email (optional):") || "";' : ''}
    if(chatId) return;
    fetch('/api/pages/${page.id}/chats/start', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visitor_name:name,visitor_email:email})})
      .then(function(r){return r.json()}).then(function(d){ chatId = d.id; addBubble(d.welcomeMsg, 'system'); });
  };

  function addBubble(text, type){
    var msgs = document.getElementById('chat-messages');
    var bubble = document.createElement('div');
    bubble.className = 'chat-bubble ' + type;
    bubble.textContent = text;
    msgs.appendChild(bubble);
    msgs.scrollTop = msgs.scrollHeight;
  }

  ws.onmessage = function(e){
    try {
      var msg = JSON.parse(e.data);
      if(msg.type === 'chat_message' && msg.data && msg.data.chat_id === chatId){
        addBubble(msg.data.message, msg.data.sender_type);
      }
    } catch(err) {}
  };

  window.submitBooking = function(e){
    e.preventDefault();
    var fd = new FormData(e.target);
    var data = Object.fromEntries(fd);
    fetch('/api/pages/${page.id}/bookings', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json()}).then(function(d){
        if(d.meet_link){ window.open(d.meet_link, '_blank'); }
        e.target.innerHTML = '<div style="text-align:center;padding:40px 20px;"><div style="font-size:3rem;margin-bottom:12px;">✓</div><h3 style="color:var(--primary);margin-bottom:8px;">Booking Confirmed!</h3><p style="color:rgba(0,0,0,0.6);">Check your email for details and meeting link.</p></div>';
      });
  };

  // Animation observer
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          entry.target.classList.add('animated');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-anim]').forEach(function(el){
      el.classList.add('animate-on-scroll');
      observer.observe(el);
    });
  }

  // FAQ accordion
  document.querySelectorAll('.faq-question').forEach(function(q){
    q.addEventListener('click', function(){
      q.parentElement.classList.toggle('open');
    });
  });
})();
</script>
${customCode?.footer_code || ''}
${customCode?.custom_js ? '<script>' + customCode.custom_js + '</script>' : ''}
${renderPopupScript(popups || [])}
</body>
</html>`;
}

function renderSection(section, services, primaryColor, secondaryColor, accentColor, anim, delay, theme) {
  const c = JSON.parse(section.content || '{}');
  const animAttr = anim ? `data-anim="${anim.enter_animation || 'fadeIn'}" style="--dur:${anim.duration_ms||600}ms;--del:${(anim.delay_ms||0)+delay}ms;--ease:${anim.easing||'ease-out'};"` : `data-anim="fadeInUp" style="--dur:600ms;--del:${delay}ms;"`;

  const renderHero = () => {
    const bg = c.bgGradient || c.background || '';
    return `<section class="hero" ${animAttr} style="${bg ? `background: ${bg};` : ''}">
      <div class="hero-bg"></div>
      <div class="container">
        <div class="hero-wrap">
          <h1>${c.headline || 'Welcome'}</h1>
          <p>${c.subheadline || ''}</p>
          <div class="hero-actions">
            ${c.ctaText ? `<a href="${c.ctaLink || '#contact'}" class="btn btn-primary">${c.ctaText}</a>` : ''}
            ${c.ctaText2 ? `<a href="${c.ctaLink2 || '#'}" class="btn btn-outline">${c.ctaText2}</a>` : ''}
          </div>
        </div>
      </div>
    </section>`;
  };

  const renderFeatures = () => {
    const items = (c.items || []).map(it => `
      <div class="feature-card" data-anim="fadeInUp">
        <div class="feature-icon">${it.icon || '⭐'}</div>
        <h3>${it.title || 'Feature'}</h3>
        <p>${it.description || ''}</p>
      </div>`).join('');
    return `<section ${animAttr}>
      <div class="container">
        <div class="section-heading">
          <h2>${c.heading || 'Why Choose Us'}</h2>
          ${c.subheading ? `<p>${c.subheading}</p>` : ''}
        </div>
        <div class="features-grid">${items}</div>
      </div>
    </section>`;
  };

  const renderCounters = () => {
    const items = (c.items || []).map(it => `
      <div class="counter-item" data-anim="scaleIn">
        <div class="counter-icon">${it.icon || '📊'}</div>
        <div class="counter-value" data-target="${it.value}">0${it.suffix || ''}</div>
        <div class="counter-label">${it.label || ''}</div>
      </div>`).join('');
    return `<section class="bg-alt" ${animAttr}>
      <div class="container">
        <div class="counters">${items}</div>
      </div>
    </section>`;
  };

  const renderTestimonials = () => {
    const items = (c.items || []).map(t => {
      const initials = (t.author || 'U').split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
      const stars = '★'.repeat(t.rating || 5);
      return `<div class="testimonial-card" data-anim="fadeInUp">
        <div class="testimonial-stars">${stars}</div>
        <div class="testimonial-quote">"${t.quote || ''}"</div>
        <div class="testimonial-author">
          <div class="testimonial-avatar">${initials}</div>
          <div>
            <div class="testimonial-name">${t.author || ''}</div>
            <div class="testimonial-role">${t.role || ''}</div>
          </div>
        </div>
      </div>`;
    }).join('');
    return `<section ${animAttr}>
      <div class="container">
        <div class="section-heading">
          <h2>${c.heading || 'What Our Clients Say'}</h2>
        </div>
        <div class="testimonials-grid">${items}</div>
      </div>
    </section>`;
  };

  const renderPricing = () => {
    const plans = (c.plans || []).map(p => `
      <div class="pricing-card ${p.highlighted ? 'highlighted' : ''}" data-anim="fadeInUp">
        <div class="pricing-name">${p.name}</div>
        <div class="pricing-amount"><span class="currency">${p.currency || '$'}</span>${p.price}<span class="period">${p.period || '/mo'}</span></div>
        <div class="pricing-desc">${p.description || ''}</div>
        <ul class="pricing-features">
          ${(p.features || []).map(f => `<li>${f}</li>`).join('')}
        </ul>
        <a href="${p.cta_link || '#contact'}" class="btn ${p.highlighted ? 'btn-primary' : 'btn-outline'}" style="width:100%;justify-content:center;">${p.cta_text || 'Get Started'}</a>
      </div>`).join('');
    return `<section class="bg-alt" ${animAttr}>
      <div class="container">
        <div class="section-heading">
          <h2>${c.heading || 'Simple, Transparent Pricing'}</h2>
          ${c.subheading ? `<p>${c.subheading}</p>` : ''}
        </div>
        <div class="pricing-grid">${plans}</div>
      </div>
    </section>`;
  };

  const renderFaq = () => {
    const items = (c.items || []).map(f => `
      <div class="faq-item">
        <div class="faq-question">${f.question}</div>
        <div class="faq-answer"><div class="faq-answer-inner">${f.answer}</div></div>
      </div>`).join('');
    return `<section ${animAttr}>
      <div class="container">
        <div class="section-heading">
          <h2>${c.heading || 'Frequently Asked Questions'}</h2>
        </div>
        <div class="faq-list">${items}</div>
      </div>
    </section>`;
  };

  const renderGallery = () => {
    const items = (c.images || []).map(img => `
      <div class="gallery-item" data-anim="scaleIn">
        <img src="${img.url}" alt="${img.caption || ''}" loading="lazy">
        ${img.caption ? `<div class="caption">${img.caption}</div>` : ''}
      </div>`).join('');
    return `<section ${animAttr}>
      <div class="container">
        <div class="section-heading">
          <h2>${c.heading || 'Our Work'}</h2>
        </div>
        <div class="gallery-grid">${items}</div>
      </div>
    </section>`;
  };

  const renderLogos = () => {
    const items = (c.items || []).map(l => `<div class="logo-item" title="${l.name}"><div>${l.logo}</div></div>`).join('');
    return `<section ${animAttr} style="padding:40px 0;">
      <div class="container">
        ${c.heading ? `<p style="text-align:center;color:rgba(0,0,0,0.5);text-transform:uppercase;font-size:0.85rem;letter-spacing:0.1em;margin-bottom:30px;">${c.heading}</p>` : ''}
        <div class="logos-grid">${items}</div>
      </div>
    </section>`;
  };

  const renderTeam = () => {
    const members = (c.members || []).map(m => {
      const initials = m.name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
      return `<div class="team-card" data-anim="fadeInUp">
        <div class="team-photo">${m.photo ? `<img src="${m.photo}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">` : initials}</div>
        <div class="team-name">${m.name}</div>
        <div class="team-role">${m.role || ''}</div>
        <div class="team-bio">${m.bio || ''}</div>
      </div>`;
    }).join('');
    return `<section ${animAttr}>
      <div class="container">
        <div class="section-heading"><h2>${c.heading || 'Meet Our Team'}</h2></div>
        <div class="team-grid">${members}</div>
      </div>
    </section>`;
  };

  const renderCtaBanner = () => {
    return `<section ${animAttr} style="padding:40px 0;">
      <div class="container">
        <div class="cta-banner" data-anim="fadeInUp">
          <h2>${c.headline || 'Ready to Get Started?'}</h2>
          <p>${c.subheadline || ''}</p>
          <a href="${c.ctaLink || '#contact'}" class="btn">${c.ctaText || 'Get Started'}</a>
        </div>
      </div>
    </section>`;
  };

  const renderContact = () => {
    const fields = c.fields || ['name','email','phone','message'];
    const inputs = fields.map(f => {
      if (f === 'message') return `<div class="form-group"><label>Message</label><textarea name="message" rows="4" required placeholder="Your message"></textarea></div>`;
      const type = f === 'email' ? 'email' : f === 'phone' ? 'tel' : 'text';
      return `<div class="form-group"><label>${f.charAt(0).toUpperCase()+f.slice(1)}</label><input type="${type}" name="${f}" ${f !== 'phone' ? 'required' : ''} placeholder="Your ${f}"></div>`;
    }).join('');
    return `<section id="contact" ${animAttr}>
      <div class="container">
        <div class="section-heading"><h2>${c.heading || 'Get In Touch'}</h2></div>
        <form class="contact-form" onsubmit="submitBooking(event)">${inputs}
          <div class="form-group"><label>Service</label><select name="service_id">${(services||[]).map(s=>`<option value="${s.id}">${s.name} (${s.duration_min}min)</option>`).join('')}</select></div>
          <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;">${c.buttonText || 'Book Now'}</button>
        </form>
      </div>
    </section>`;
  };

  const renderFooter = () => {
    const columns = (c.columns || []).map(col => `<div class="footer-col"><h4>${col.title}</h4>${(col.links || []).map(l => `<a href="#">${l}</a>`).join('')}</div>`).join('');
    return `<footer><div class="container"><div class="footer-grid"><div class="footer-col"><h4>${page?.title || 'Brand'}</h4><p style="color:rgba(0,0,0,0.6);">${c.text || ''}</p></div>${columns}</div><div class="footer-bottom">${c.copyright || c.text || '© 2025 All rights reserved.'}</div></div></footer>`;
  };

  const renderVideoBg = () => {
    let videoEl = '';
    if (c.video_type === 'youtube' && c.video_url) {
      const vid = c.video_url.includes('embed/') ? c.video_url.split('embed/')[1].split('?')[0] : c.video_url.split('v=')[1]?.split('&')[0] || '';
      videoEl = `<iframe src="https://www.youtube.com/embed/${vid}?autoplay=${c.autoplay ? 1 : 0}&mute=${c.muted ? 1 : 0}&controls=${c.controls ? 1 : 0}&loop=${c.loop ? 1 : 0}&playlist=${vid}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" allow="autoplay; encrypted-media;"></iframe>`;
    } else if (c.video_type === 'vimeo' && c.video_url) {
      videoEl = `<iframe src="${c.video_url}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;"></iframe>`;
    } else if (c.video_url) {
      videoEl = `<video class="video-bg" autoplay ${c.muted ? 'muted' : ''} ${c.loop ? 'loop' : ''} ${c.controls ? 'controls' : ''}><source src="${c.video_url}"></video>`;
    }
    return `<section class="video-section" style="position:relative;min-height:80vh;display:flex;align-items:center;">
      ${videoEl}
      <div class="video-overlay" style="background:${c.overlay_color || '#000000'};opacity:${c.overlay_opacity || 0.4};"></div>
      <div class="video-content container">
        <h2 style="color:#fff;font-size:3rem;margin-bottom:20px;">${c.headline || ''}</h2>
        <p style="color:rgba(255,255,255,0.9);font-size:1.2rem;max-width:600px;margin:0 auto 30px;">${c.subheadline || ''}</p>
        ${c.ctaText ? `<a href="${c.ctaLink || '#'}" class="btn btn-primary">${c.ctaText}</a>` : ''}
      </div>
    </section>`;
  };

  const renderCountdown = () => {
    const date = c.target_date || new Date(Date.now() + 30 * 86400000).toISOString();
    return `<section ${animAttr} style="text-align:center;">
      <div class="container">
        <h2>${c.title || 'Countdown'}</h2>
        <p style="margin-bottom:30px;color:rgba(0,0,0,0.6);">${c.subtitle || ''}</p>
        <div class="countdown-grid" data-target="${date}">
          <div class="countdown-item"><div class="countdown-value" data-unit="days">00</div><div class="countdown-label">Days</div></div>
          <div class="countdown-item"><div class="countdown-value" data-unit="hours">00</div><div class="countdown-label">Hours</div></div>
          <div class="countdown-item"><div class="countdown-value" data-unit="minutes">00</div><div class="countdown-label">Minutes</div></div>
          <div class="countdown-item"><div class="countdown-value" data-unit="seconds">00</div><div class="countdown-label">Seconds</div></div>
        </div>
      </div>
    </section>`;
  };

  const renderers = {
    hero: renderHero, features: renderFeatures, counters: renderCounters,
    testimonials: renderTestimonials, pricing: renderPricing, faq: renderFaq,
    gallery: renderGallery, logos: renderLogos, team: renderTeam,
    cta_banner: renderCtaBanner, contact: renderContact, footer: renderFooter,
    video_bg: renderVideoBg, countdown: renderCountdown
  };

  const renderer = renderers[section.type];
  return renderer ? renderer() : '';
}

function renderCountdownScript() {
  return `<script>
document.querySelectorAll('.countdown-grid[data-target]').forEach(function(grid){
  var target = new Date(grid.dataset.target).getTime();
  function update(){
    var now = Date.now();
    var diff = Math.max(0, target - now);
    var d = Math.floor(diff / 86400000);
    var h = Math.floor((diff % 86400000) / 3600000);
    var m = Math.floor((diff % 3600000) / 60000);
    var s = Math.floor((diff % 60000) / 1000);
    grid.querySelector('[data-unit="days"]').textContent = String(d).padStart(2, '0');
    grid.querySelector('[data-unit="hours"]').textContent = String(h).padStart(2, '0');
    grid.querySelector('[data-unit="minutes"]').textContent = String(m).padStart(2, '0');
    grid.querySelector('[data-unit="seconds"]').textContent = String(s).padStart(2, '0');
    if (diff === 0) clearInterval(timer);
  }
  update();
  var timer = setInterval(update, 1000);
});
</script>`;
}

function renderCounterScript(counters) {
  if (!counters || counters.length === 0) return '';
  return `<script>
document.querySelectorAll('.counter-value[data-target]').forEach(function(el){
  var target = parseInt(el.dataset.target);
  var suffix = el.textContent.replace(/[0-9]/g, '');
  var current = 0;
  var step = target / 60;
  var timer = setInterval(function(){
    current += step;
    if (current >= target) { current = target; clearInterval(timer); }
    el.textContent = Math.floor(current) + suffix;
  }, 30);
});
</script>`;
}

function renderPopups(popups, primaryColor) {
  if (!popups || popups.length === 0) return '';
  return popups.filter(p => p.active).map(p => `
    <div class="popup-overlay" id="popup-${p.id}" data-trigger="${p.trigger_type}" data-value="${p.trigger_value}" data-once="${p.show_once}">
      <div class="popup-box">
        <button class="popup-close" onclick="closePopup('${p.id}')">×</button>
        ${p.image_url ? `<img src="${p.image_url}" style="width:100%;border-radius:12px;margin-bottom:20px;">` : ''}
        ${p.title ? `<h2 style="margin-bottom:12px;">${p.title}</h2>` : ''}
        <p style="color:rgba(0,0,0,0.7);margin-bottom:24px;">${p.content || ''}</p>
        <a href="${p.cta_link || '#'}" class="btn btn-primary" style="width:100%;justify-content:center;">${p.cta_text || 'Close'}</a>
      </div>
    </div>`).join('');
}

function renderPopupScript(popups) {
  if (!popups || popups.length === 0) return '';
  return `<script>
window.closePopup = function(id){
  var el = document.getElementById('popup-' + id);
  if (el) { el.classList.remove('show'); if (el.dataset.once === '1') sessionStorage.setItem('popup-' + id + '-closed', '1'); }
};
document.querySelectorAll('.popup-overlay').forEach(function(popup){
  if (popup.dataset.once === '1' && sessionStorage.getItem(popup.id + '-closed')) return;
  var trigger = popup.dataset.trigger;
  var value = parseInt(popup.dataset.value);
  var show = function(){ popup.classList.add('show'); };
  if (trigger === 'time') setTimeout(show, value * 1000);
  else if (trigger === 'scroll') {
    var triggerPx = value * 100;
    window.addEventListener('scroll', function(){
      if (window.scrollY > triggerPx) show();
    }, { once: true });
  }
});
</script>`;
}

function wsProto() { return (server.address?.()?.secure || window.location.protocol === 'https:') ? 'wss' : 'ws'; }

// ── Reminder Job (runs every 5 min) ──────────────────────────
setInterval(() => {
  const now = new Date();
  const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const reminders = db.prepare(`
    SELECT b.*, s.notification_email FROM bookings b
    JOIN pages p ON b.page_id = p.id
    LEFT JOIN notifications s ON s.page_id = p.id AND s.event = 'booking_reminder' AND s.enabled = 1
    WHERE b.date = ? AND b.reminder_sent = 0
  `).all(tomorrowStr);

  reminders.forEach(booking => {
    sendEmail({
      to: booking.visitor_email,
      subject: 'Reminder: Your booking is tomorrow!',
      html: `<p>Hi ${booking.visitor_name}, reminder: your booking is <strong>${booking.date} at ${booking.time_slot}</strong>.</p>
             <p>Join: <a href="${booking.meet_link}">${booking.meet_link}</a></p>`
    });
    sendWhatsApp({
      phone: booking.visitor_phone,
      pageId: booking.page_id,
      message: `⏰ Reminder: Your booking is tomorrow at ${booking.time_slot}. Link: ${booking.meet_link}`
    });
    db.prepare('UPDATE bookings SET reminder_sent=1 WHERE id=?').run(booking.id);
  });
}, 300000); // every 5 minutes

// ── Start Server ─────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n  🚀 BookMe API running on http://localhost:${PORT}`);
  console.log(`  📡 WebSocket  : ws://localhost:${PORT}/ws`);
  console.log(`  🗄  Data dir   : ${DATA_DIR}\n`);
});

// ============================================================
//  CRM SUITE — FULL MULTI-USER ROUTES
// ============================================================

// ── C.1 CRM Users (Team) ────────────────────────────────────

app.get('/api/crm/users', auth, (req, res) => {
  const { status, team_id, role, search } = req.query;
  let sql = 'SELECT id,email,name,phone,job_title,department,role,permissions,team_id,reporting_to,timezone,status,last_login_at,avatar_url,created_at FROM crm_users WHERE 1=1', params = [];
  if (status) { sql += ' AND status=?'; params.push(status); }
  if (team_id) { sql += ' AND team_id=?'; params.push(team_id); }
  if (role) { sql += ' AND role=?'; params.push(role); }
  if (search) { sql += ' AND (name LIKE ? OR email LIKE ? OR job_title LIKE ?)'; params.push('%'+search+'%', '%'+search+'%', '%'+search+'%'); }
  sql += ' ORDER BY name ASC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/crm/users/:id', auth, (req, res) => {
  const u = db.prepare('SELECT * FROM crm_users WHERE id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'User not found' });
  res.json(u);
});

app.post('/api/crm/users', auth, (req, res) => {
  const { email, password, name, phone, job_title, department, role, team_id, reporting_to, timezone, permissions, status } = req.body;
  if (!email || !password || !name) return res.status(400).json({ error: 'Required: email, password, name' });
  const pw = bcrypt.hashSync(password, 10);
  const id = uuidv4();
  db.prepare('INSERT INTO crm_users (id,email,password,name,phone,job_title,department,role,team_id,reporting_to,timezone,permissions,status,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, email, pw, name, phone, job_title, department, role || 'agent', team_id, reporting_to, timezone || 'UTC', JSON.stringify(permissions || {}), status || 'active', req.admin.id);
  logAudit(req.admin.id, 'crm_user_create', `Created CRM user ${email} with role ${role || 'agent'}`);
  res.json({ id, email, name, role, status });
});

app.put('/api/crm/users/:id', auth, (req, res) => {
  const { email, name, phone, job_title, department, role, team_id, reporting_to, timezone, permissions, status, avatar_url } = req.body;
  db.prepare('UPDATE crm_users SET email=?,name=?,phone=?,job_title=?,department=?,role=?,team_id=?,reporting_to=?,timezone=?,permissions=?,status=?,avatar_url=?,updated_at=datetime("now") WHERE id=?')
    .run(email, name, phone, job_title, department, role, team_id, reporting_to, timezone, JSON.stringify(permissions || {}), status, avatar_url, req.params.id);
  logAudit(req.admin.id, 'crm_user_update', `Updated CRM user ${req.params.id}`);
  res.json({ message: 'Updated' });
});

app.patch('/api/crm/users/:id/password', auth, (req, res) => {
  const { new_password } = req.body;
  if (!new_password) return res.status(400).json({ error: 'new_password required' });
  db.prepare('UPDATE crm_users SET password=? WHERE id=?').run(bcrypt.hashSync(new_password, 10), req.params.id);
  logAudit(req.admin.id, 'crm_user_password', `Password reset for CRM user ${req.params.id}`);
  res.json({ message: 'Password updated' });
});

app.delete('/api/crm/users/:id', auth, (req, res) => {
  if (req.params.id === req.admin.id) return res.status(400).json({ error: 'Cannot delete self' });
  db.prepare('DELETE FROM crm_users WHERE id=?').run(req.params.id);
  logAudit(req.admin.id, 'crm_user_delete', `Deleted CRM user ${req.params.id}`);
  res.json({ message: 'Deleted' });
});

// ── C.2 Teams ───────────────────────────────────────────────

app.get('/api/crm/teams', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_teams ORDER BY name ASC').all());
});

app.post('/api/crm/teams', auth, (req, res) => {
  const { name, description, color, manager_id, parent_id, territory, type } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_teams (id,name,description,color,manager_id,parent_id,territory,type) VALUES (?,?,?,?,?,?,?,?)').run(id, name, description, color, manager_id, parent_id, territory, type || 'sales');
  logAudit(req.admin.id, 'team_create', `Created team ${name}`);
  res.json({ id, name });
});

app.put('/api/crm/teams/:id', auth, (req, res) => {
  const { name, description, color, manager_id, parent_id, territory, type, active } = req.body;
  db.prepare('UPDATE crm_teams SET name=?,description=?,color=?,manager_id=?,parent_id=?,territory=?,type=?,active=? WHERE id=?').run(name, description, color, manager_id, parent_id, territory, type, active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/teams/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_teams WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.3 Pipelines ───────────────────────────────────────────

app.get('/api/crm/pipelines', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM crm_pipelines ORDER BY display_order').all();
  rows.forEach(p => {
    p.stages = db.prepare('SELECT * FROM crm_pipeline_stages WHERE pipeline_id=? ORDER BY display_order').all(p.id);
  });
  res.json(rows);
});

app.post('/api/crm/pipelines', auth, (req, res) => {
  const { name, description, stages, is_default } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_pipelines (id,name,description,is_default,display_order,created_by) VALUES (?,?,?,?,?,?)').run(id, name, description, is_default ? 1 : 0, 0, req.admin.id);
  if (stages && Array.isArray(stages)) {
    const si = db.prepare('INSERT INTO crm_pipeline_stages (id,pipeline_id,name,probability,color,display_order,sla_hours,is_won_stage,is_lost_stage) VALUES (?,?,?,?,?,?,?,?,?)');
    stages.forEach((s, i) => si.run(uuidv4(), id, s.name, s.probability || 50, s.color || '#6366f1', i, s.sla_hours || 0, s.is_won_stage || 0, s.is_lost_stage || 0));
  }
  logAudit(req.admin.id, 'pipeline_create', `Created pipeline ${name}`);
  res.json({ id, name });
});

app.put('/api/crm/pipelines/:id', auth, (req, res) => {
  const { name, description, is_default, stages } = req.body;
  db.prepare('UPDATE crm_pipelines SET name=?,description=?,is_default=? WHERE id=?').run(name, description, is_default ? 1 : 0, req.params.id);
  if (stages && Array.isArray(stages)) {
    db.prepare('DELETE FROM crm_pipeline_stages WHERE pipeline_id=?').run(req.params.id);
    const si = db.prepare('INSERT INTO crm_pipeline_stages (id,pipeline_id,name,probability,color,display_order,sla_hours,is_won_stage,is_lost_stage) VALUES (?,?,?,?,?,?,?,?,?)');
    stages.forEach((s, i) => si.run(uuidv4(), req.params.id, s.name, s.probability || 50, s.color || '#6366f1', i, s.sla_hours || 0, s.is_won_stage || 0, s.is_lost_stage || 0));
  }
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/pipelines/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_pipelines WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.4 Lead Sources & Statuses ────────────────────────────

app.get('/api/crm/lead-sources', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_lead_sources ORDER BY name ASC').all());
});

app.post('/api/crm/lead-sources', auth, (req, res) => {
  const { name, type, cost_per_lead } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_lead_sources (id,name,type,cost_per_lead,active) VALUES (?,?,?,?,1)').run(id, name, type || 'manual', cost_per_lead || 0);
  res.json({ id, name });
});

app.get('/api/crm/lead-statuses', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_lead_statuses ORDER BY display_order ASC').all());
});

app.post('/api/crm/lead-statuses', auth, (req, res) => {
  const { name, color, is_converted, is_disqualified } = req.body;
  const max = db.prepare('SELECT max(display_order) as m FROM crm_lead_statuses').get().m || 0;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_lead_statuses (id,name,color,display_order,is_converted,is_disqualified) VALUES (?,?,?,?,?,?)').run(id, name, color, max + 1, is_converted ? 1 : 0, is_disqualified ? 1 : 0);
  res.json({ id, name });
});

// ── C.5 Lifecycle Stages & Rules ────────────────────────────

app.get('/api/crm/lifecycle-stages', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_lifecycle_stages ORDER BY display_order ASC').all());
});

app.put('/api/crm/lifecycle-stages/:id', auth, (req, res) => {
  const { name, description, color, score_min, score_max, auto_assign_team_id, active } = req.body;
  db.prepare('UPDATE crm_lifecycle_stages SET name=?,description=?,color=?,score_min=?,score_max=?,auto_assign_team_id=?,active=? WHERE id=?').run(name, description, color, score_min, score_max, auto_assign_team_id, active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.post('/api/crm/lifecycle-rules', auth, (req, res) => {
  const { name, from_stage_id, to_stage_id, trigger_event, condition_json, score_threshold } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_lifecycle_rules (id,name,from_stage_id,to_stage_id,trigger_event,condition_json,score_threshold,active) VALUES (?,?,?,?,?,?,?,1)').run(id, name, from_stage_id, to_stage_id, trigger_event, JSON.stringify(condition_json || {}), score_threshold || 0);
  res.json({ id });
});

app.get('/api/crm/lifecycle-rules', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_lifecycle_rules ORDER BY created_at DESC').all());
});

// ── C.6 Leads (CRUD + Assignment + Search + Filters) ────────

function buildLeadQuery(req, sql, params) {
  const { search, status_id, stage_id, pipeline_id, owner_user_id, team_id, source_id, score_grade, page_id, lifecycle_stage_id, tag, min_score, max_score, has_deal, sort, order } = req.query;
  if (search) {
    sql += ' AND (full_name LIKE ? OR email LIKE ? OR phone LIKE ? OR company LIKE ?)';
    params.push('%'+search+'%', '%'+search+'%', '%'+search+'%', '%'+search+'%');
  }
  if (status_id) { sql += ' AND status_id=?'; params.push(status_id); }
  if (stage_id) { sql += ' AND stage_id=?'; params.push(stage_id); }
  if (pipeline_id) { sql += ' AND pipeline_id=?'; params.push(pipeline_id); }
  if (owner_user_id) { sql += ' AND owner_user_id=?'; params.push(owner_user_id); }
  if (team_id) { sql += ' AND team_id=?'; params.push(team_id); }
  if (source_id) { sql += ' AND source_id=?'; params.push(source_id); }
  if (score_grade) { sql += ' AND score_grade=?'; params.push(score_grade); }
  if (lifecycle_stage_id) { sql += ' AND lifecycle_stage_id=?'; params.push(lifecycle_stage_id); }
  if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
  if (min_score) { sql += ' AND score >= ?'; params.push(min_score); }
  if (max_score) { sql += ' AND score <= ?'; params.push(max_score); }
  if (has_deal === 'true') { sql += ' AND converted_to_deal_id IS NOT NULL'; }
  if (tag) { sql += ' AND tags_json LIKE ?'; params.push('%'+tag+'%'); }
  const sortCol = (sort === 'score' || sort === 'estimated_value' || sort === 'name') ? sort : 'created_at';
  const sortDir = (order === 'asc') ? 'ASC' : 'DESC';
  sql += ` ORDER BY ${sortCol} ${sortDir}`;
  return sql;
}

app.get('/api/crm/leads', auth, (req, res) => {
  let sql = 'SELECT * FROM crm_leads WHERE 1=1', params = [];
  buildLeadQuery(req, sql, params);
  const limit = parseInt(req.query.limit) || 100;
  sql += ` LIMIT ${limit}`;
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/crm/leads/:id', auth, (req, res) => {
  const lead = db.prepare('SELECT * FROM crm_leads WHERE id=?').get(req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  // Include history
  lead.history = db.prepare('SELECT * FROM crm_lead_assignment_history WHERE lead_id=? ORDER BY assigned_at DESC').all(req.params.id);
  lead.scoreHistory = db.prepare('SELECT * FROM crm_lead_score_history WHERE lead_id=? ORDER BY created_at DESC').all(req.params.id);
  res.json(lead);
});

app.post('/api/crm/leads', auth, (req, res) => {
  const {
    first_name, last_name, full_name, email, phone, company, job_title, website,
    source_id, source_detail, utm_source, utm_medium, utm_campaign, utm_term, utm_content,
    status_id, lifecycle_stage_id, pipeline_id, stage_id, owner_user_id, team_id,
    estimated_value, currency, tags_json, custom_fields_json,
    do_not_contact, bant_budget, bant_authority, bant_need, bant_timeline,
    page_id
  } = req.body;
  const id = uuidv4();
  const now = new Date().toISOString();
  db.prepare('INSERT INTO crm_leads (id,first_name,last_name,full_name,email,phone,company,job_title,website,source_id,source_detail,utm_source,utm_medium,utm_campaign,utm_term,utm_content,status_id,lifecycle_stage_id,pipeline_id,stage_id,owner_user_id,team_id,estimated_value,currency,tags_json,custom_fields_json,do_not_contact,bant_budget,bant_authority,bant_need,bant_timeline,page_id,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, first_name, last_name, full_name || `${first_name || ''} ${last_name || ''}`.trim(), email, phone, company, job_title, website, source_id, source_detail, utm_source, utm_medium, utm_campaign, utm_term, utm_content, status_id, lifecycle_stage_id || 'subscriber', pipeline_id, stage_id, owner_user_id, team_id, estimated_value || 0, currency || 'USD', JSON.stringify(tags_json || []), JSON.stringify(custom_fields_json || {}), do_not_contact ? 1 : 0, bant_budget || 0, bant_authority || 0, bant_need || 0, bant_timeline || 0, page_id, req.admin.id, now);

  // Log assignment
  if (owner_user_id) {
    db.prepare('INSERT INTO crm_lead_assignment_history (id,lead_id,to_user,assigned_by,reason) VALUES (?,?,?,?,?)').run(uuidv4(), id, owner_user_id, req.admin.id, 'Manual assignment');
  }

  // Log activity
  db.prepare('INSERT INTO crm_activity_log (id,entity_type,entity_id,event_type,description,actor_user_id) VALUES (?,?,?,?,?,?)').run(uuidv4(), 'lead', id, 'lead_created', `Lead ${full_name || email} created`, req.admin.id);

  logAudit(req.admin.id, 'lead_create', `Created lead ${id} (${email})`);
  res.json({ id, message: 'Lead created' });
});

app.put('/api/crm/leads/:id', auth, (req, res) => {
  const lead = db.prepare('SELECT * FROM crm_leads WHERE id=?').get(req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  const {
    first_name, last_name, full_name, email, phone, company, job_title, website,
    source_id, source_detail, status_id, lifecycle_stage_id, pipeline_id, stage_id,
    owner_user_id, team_id, estimated_value, currency, do_not_contact,
    bant_budget, bant_authority, bant_need, bant_timeline,
    score, score_grade, tags_json, custom_fields_json, next_followup_at
  } = req.body;

  // Track lifecycle stage change
  if (lifecycle_stage_id && lifecycle_stage_id !== lead.lifecycle_stage_id) {
    db.prepare('INSERT INTO crm_lead_assignment_history (id,lead_id,from_user,to_user,reason) VALUES (?,?,?,?,?)').run(uuidv4(), req.params.id, lead.owner_user_id, owner_user_id || lead.owner_user_id, `Lifecycle: ${lead.lifecycle_stage_id} → ${lifecycle_stage_id}`);
  }
  if (owner_user_id && owner_user_id !== lead.owner_user_id) {
    db.prepare('INSERT INTO crm_lead_assignment_history (id,lead_id,from_user,to_user,reason) VALUES (?,?,?,?,?)').run(uuidv4(), req.params.id, lead.owner_user_id, owner_user_id, 'Manual reassignment');
  }

  db.prepare('UPDATE crm_leads SET first_name=?,last_name=?,full_name=?,email=?,phone=?,company=?,job_title=?,website=?,source_id=?,source_detail=?,status_id=?,lifecycle_stage_id=?,pipeline_id=?,stage_id=?,owner_user_id=?,team_id=?,estimated_value=?,currency=?,do_not_contact=?,bant_budget=?,bant_authority=?,bant_need=?,bant_timeline=?,score=?,score_grade=?,tags_json=?,custom_fields_json=?,next_followup_at=?,updated_at=datetime("now") WHERE id=?')
    .run(first_name, last_name, full_name, email, phone, company, job_title, website, source_id, source_detail, status_id, lifecycle_stage_id, pipeline_id, stage_id, owner_user_id, team_id, estimated_value, currency, do_not_contact ? 1 : 0, bant_budget || 0, bant_authority || 0, bant_need || 0, bant_timeline || 0, score || 0, score_grade || 'cold', JSON.stringify(tags_json || []), JSON.stringify(custom_fields_json || {}), next_followup_at, req.params.id);

  db.prepare('INSERT INTO crm_activity_log (id,entity_type,entity_id,event_type,description,actor_user_id) VALUES (?,?,?,?,?,?)').run(uuidv4(), 'lead', req.params.id, 'lead_updated', `Lead updated`, req.admin.id);
  logAudit(req.admin.id, 'lead_update', `Updated lead ${req.params.id}`);
  res.json({ message: 'Updated' });
});

app.post('/api/crm/leads/:id/assign', auth, (req, res) => {
  const { user_id, reason, rule_id } = req.body;
  const lead = db.prepare('SELECT * FROM crm_leads WHERE id=?').get(req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  db.prepare('INSERT INTO crm_lead_assignment_history (id,lead_id,from_user,to_user,reason,rule_id,assigned_by) VALUES (?,?,?,?,?,?,?)').run(uuidv4(), req.params.id, lead.owner_user_id, user_id, reason || 'Manual', rule_id, req.admin.id);
  db.prepare('UPDATE crm_leads SET owner_user_id=?,updated_at=datetime("now") WHERE id=?').run(user_id, req.params.id);
  db.prepare('INSERT INTO crm_activity_log (id,entity_type,entity_id,event_type,description,actor_user_id) VALUES (?,?,?,?,?,?)').run(uuidv4(), 'lead', req.params.id, 'assigned', `Assigned to user ${user_id}`, req.admin.id);

  // Notify assignee
  const assignee = db.prepare('SELECT * FROM crm_users WHERE id=?').get(user_id);
  if (assignee) {
    db.prepare('INSERT INTO crm_notifications (id,user_id,type,title,message,entity_type,entity_id,link) VALUES (?,?,?,?,?,?,?,?)').run(uuidv4(), user_id, 'assignment', 'New Lead Assigned', `You have been assigned lead: ${lead.full_name || lead.email}`, 'lead', req.params.id, `/crm/leads/${req.params.id}`);
  }
  res.json({ message: 'Assigned' });
});

app.post('/api/crm/leads/:id/score', auth, (req, res) => {
  const { delta, reason, rule_id } = req.body;
  const lead = db.prepare('SELECT * FROM crm_leads WHERE id=?').get(req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  const prevScore = lead.score;
  const newScore = Math.max(0, Math.min(100, prevScore + delta));
  const grade = newScore >= 80 ? 'very_hot' : newScore >= 60 ? 'hot' : newScore >= 40 ? 'warm' : 'cold';
  db.prepare('UPDATE crm_leads SET score=?,score_grade=? WHERE id=?').run(newScore, grade, req.params.id);
  db.prepare('INSERT INTO crm_lead_score_history (id,lead_id,rule_id,score_delta,previous_score,new_score,reason) VALUES (?,?,?,?,?,?,?)').run(uuidv4(), req.params.id, rule_id, delta, prevScore, newScore, reason || 'manual');
  res.json({ score: newScore, grade });
});

app.post('/api/crm/leads/:id/tag', auth, (req, res) => {
  const { tag } = req.body;
  const lead = db.prepare('SELECT tags_json FROM crm_leads WHERE id=?').get(req.params.id);
  const tags = JSON.parse(lead.tags_json || '[]');
  if (!tags.includes(tag)) tags.push(tag);
  db.prepare('UPDATE crm_leads SET tags_json=? WHERE id=?').run(JSON.stringify(tags), req.params.id);
  res.json({ tags });
});

app.delete('/api/crm/leads/:id/tag', auth, (req, res) => {
  const { tag } = req.body;
  const lead = db.prepare('SELECT tags_json FROM crm_leads WHERE id=?').get(req.params.id);
  const tags = JSON.parse(lead.tags_json || '[]').filter(t => t !== tag);
  db.prepare('UPDATE crm_leads SET tags_json=? WHERE id=?').run(JSON.stringify(tags), req.params.id);
  res.json({ tags });
});

app.delete('/api/crm/leads/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_leads WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Bulk lead operations
app.post('/api/crm/leads/bulk', auth, (req, res) => {
  const { lead_ids, action, value } = req.body;
  if (!Array.isArray(lead_ids) || !action) return res.status(400).json({ error: 'lead_ids and action required' });
  const placeholders = lead_ids.map(() => '?').join(',');
  switch (action) {
    case 'assign':
      db.prepare(`UPDATE crm_leads SET owner_user_id=?,updated_at=datetime('now') WHERE id IN (${placeholders})`).run(value, ...lead_ids);
      break;
    case 'status':
      db.prepare(`UPDATE crm_leads SET status_id=?,updated_at=datetime('now') WHERE id IN (${placeholders})`).run(value, ...lead_ids);
      break;
    case 'stage':
      db.prepare(`UPDATE crm_leads SET lifecycle_stage_id=?,updated_at=datetime('now') WHERE id IN (${placeholders})`).run(value, ...lead_ids);
      break;
    case 'tag':
      lead_ids.forEach(lid => {
        const lead = db.prepare('SELECT tags_json FROM crm_leads WHERE id=?').get(lid);
        const tags = JSON.parse(lead.tags_json || '[]');
        if (!tags.includes(value)) { tags.push(value); db.prepare('UPDATE crm_leads SET tags_json=? WHERE id=?').run(JSON.stringify(tags), lid); }
      });
      break;
    case 'delete':
      db.prepare(`DELETE FROM crm_leads WHERE id IN (${placeholders})`).run(...lead_ids);
      break;
  }
  logAudit(req.admin.id, 'lead_bulk', `Bulk ${action} on ${lead_ids.length} leads`);
  res.json({ message: `Bulk ${action} completed`, count: lead_ids.length });
});

// ── C.7 Deals ───────────────────────────────────────────────

app.get('/api/crm/deals', auth, (req, res) => {
  const { pipeline_id, stage_id, status, owner_user_id, team_id, search, min_amount, max_amount } = req.query;
  let sql = 'SELECT * FROM crm_deals WHERE 1=1', params = [];
  if (pipeline_id) { sql += ' AND pipeline_id=?'; params.push(pipeline_id); }
  if (stage_id) { sql += ' AND stage_id=?'; params.push(stage_id); }
  if (status) { sql += ' AND status=?'; params.push(status); }
  if (owner_user_id) { sql += ' AND owner_user_id=?'; params.push(owner_user_id); }
  if (team_id) { sql += ' AND team_id=?'; params.push(team_id); }
  if (search) { sql += ' AND (name LIKE ? OR description LIKE ?)'; params.push('%'+search+'%', '%'+search+'%'); }
  if (min_amount) { sql += ' AND amount >= ?'; params.push(min_amount); }
  if (max_amount) { sql += ' AND amount <= ?'; params.push(max_amount); }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/crm/deals/:id', auth, (req, res) => {
  const deal = db.prepare('SELECT * FROM crm_deals WHERE id=?').get(req.params.id);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });
  deal.history = db.prepare('SELECT * FROM crm_deal_history WHERE deal_id=? ORDER BY created_at DESC LIMIT 50').all(req.params.id);
  res.json(deal);
});

app.post('/api/crm/deals', auth, (req, res) => {
  const { name, lead_id, contact_id, company_id, pipeline_id, stage_id, amount, currency, expected_close, description, next_step, priority, owner_user_id, team_id, tag_array, forecast_category } = req.body;
  if (!name || !pipeline_id) return res.status(400).json({ error: 'name and pipeline_id required' });
  const id = uuidv4();
  const stage = db.prepare('SELECT * FROM crm_pipeline_stages WHERE id=?').get(stage_id);
  const prob = stage?.probability || 50;
  db.prepare('INSERT INTO crm_deals (id,name,lead_id,contact_id,company_id,pipeline_id,stage_id,status,amount,currency,expected_close,probability,weighted_amount,description,next_step,priority,owner_user_id,team_id,tag_array,forecast_category,page_id,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, name, lead_id, contact_id, company_id, pipeline_id, stage_id, 'open', amount || 0, currency || 'USD', expected_close, prob, (amount || 0) * prob / 100, description, next_step, priority || 'medium', owner_user_id, team_id, JSON.stringify(tag_array || []), forecast_category || 'pipeline', null, req.admin.id, new Date().toISOString());
  db.prepare('INSERT INTO crm_deal_history (id,deal_id,event_type,description,actor_user_id) VALUES (?,?,?,?,?)').run(uuidv4(), id, 'created', `Deal "${name}" created in ${stage?.name || 'new'} stage`, req.admin.id);
  res.json({ id, name, probability: prob });
});

app.put('/api/crm/deals/:id', auth, (req, res) => {
  const deal = db.prepare('SELECT * FROM crm_deals WHERE id=?').get(req.params.id);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });
  const { name, stage_id, status, amount, expected_close, close_date, description, next_step, competitor, loss_reason, win_reason, priority, owner_user_id, tag_array, forecast_category } = req.body;

  let changes = [];
  if (stage_id && stage_id !== deal.stage_id) {
    const newStage = db.prepare('SELECT * FROM crm_pipeline_stages WHERE id=?').get(stage_id);
    db.prepare('INSERT INTO crm_deal_history (id,deal_id,event_type,from_value,to_value,description,actor_user_id) VALUES (?,?,?,?,?,?,?)').run(uuidv4(), req.params.id, 'stage_changed', deal.stage_id, stage_id, `Moved from "${deal.stage_id}" to "${newStage?.name || stage_id}"`, req.admin.id);
    changes.push('stage');
  }
  if (amount && parseFloat(amount) !== parseFloat(deal.amount)) {
    db.prepare('INSERT INTO crm_deal_history (id,deal_id,event_type,from_value,to_value,description,actor_user_id) VALUES (?,?,?,?,?,?,?)').run(uuidv4(), req.params.id, 'amount_changed', deal.amount, amount, `Amount changed`, req.admin.id);
    changes.push('amount');
  }

  const stage = db.prepare('SELECT * FROM crm_pipeline_stages WHERE id=?').get(stage_id || deal.stage_id);
  const prob = stage?.probability || deal.probability;
  const weight = (amount || deal.amount || 0) * prob / 100;

  db.prepare('UPDATE crm_deals SET name=?,stage_id=?,status=?,amount=?,expected_close=?,close_date=?,probability=?,weighted_amount=?,description=?,next_step=?,competitor=?,loss_reason=?,win_reason=?,priority=?,owner_user_id=?,tag_array=?,forecast_category=? WHERE id=?')
    .run(name, stage_id || deal.stage_id, status || deal.status, amount || deal.amount, expected_close || deal.expected_close, close_date || deal.close_date, prob, weight, description, next_step, competitor || deal.competitor, loss_reason || deal.loss_reason, win_reason || deal.win_reason, priority || deal.priority, owner_user_id || deal.owner_user_id, JSON.stringify(tag_array || JSON.parse(deal.tag_array || '[]')), forecast_category || deal.forecast_category, req.params.id);

  if (status === 'won') {
    const lead = db.prepare('SELECT * FROM crm_leads WHERE id=?').get(deal.lead_id);
    if (lead) {
      db.prepare('UPDATE crm_leads SET status_id=?,lifecycle_stage_id="customer",converted_at=datetime("now"),converted_to_deal_id=? WHERE id=?').run(lead.status_id, req.params.id, deal.lead_id);
    }
    db.prepare('INSERT INTO crm_deal_history (id,deal_id,event_type,description,actor_user_id) VALUES (?,?,?,?,?)').run(uuidv4(), req.params.id, 'won', 'Deal marked as won', req.admin.id);
  }
  if (status === 'lost') {
    db.prepare('INSERT INTO crm_deal_history (id,deal_id,event_type,description,actor_user_id) VALUES (?,?,?,?,?)').run(uuidv4(), req.params.id, 'lost', `Deal lost: ${loss_reason || 'unknown'}`, req.admin.id);
  }

  logAudit(req.admin.id, 'deal_update', `Updated deal ${req.params.id}: ${changes.join(',') || 'details'}`);
  res.json({ message: 'Updated', changes });
});

app.delete('/api/crm/deals/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_deals WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.8 Tasks ───────────────────────────────────────────────

app.get('/api/crm/tasks', auth, (req, res) => {
  const { assigned_to, status, priority, lead_id, deal_id, contact_id, overdue, search } = req.query;
  let sql = 'SELECT * FROM crm_tasks WHERE 1=1', params = [];
  if (assigned_to) { sql += ' AND assigned_to=?'; params.push(assigned_to); }
  if (status) { sql += ' AND status=?'; params.push(status); }
  if (priority) { sql += ' AND priority=?'; params.push(priority); }
  if (lead_id) { sql += ' AND lead_id=?'; params.push(lead_id); }
  if (deal_id) { sql += ' AND deal_id=?'; params.push(deal_id); }
  if (contact_id) { sql += ' AND contact_id=?'; params.push(contact_id); }
  if (overdue === 'true') { sql += ' AND status NOT IN ("completed","cancelled") AND due_date < date("now")'; }
  if (search) { sql += ' AND (title LIKE ? OR description LIKE ?)'; params.push('%'+search+'%', '%'+search+'%'); }
  sql += ' ORDER BY priority DESC, due_date ASC, created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/crm/tasks/:id', auth, (req, res) => {
  const task = db.prepare('SELECT * FROM crm_tasks WHERE id=?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  task.comments = db.prepare('SELECT * FROM crm_task_comments WHERE task_id=? ORDER BY created_at ASC').all(req.params.id);
  res.json(task);
});

app.post('/api/crm/tasks', auth, (req, res) => {
  const { title, description, type, lead_id, contact_id, deal_id, company_id, assigned_to, watchers_json, priority, due_date, due_time, start_date, estimated_hours, tag_array, checklist_json, recurrence_json, parent_task_id, page_id } = req.body;
  const id = uuidv4();
  const status = (due_date && new Date(due_date) < new Date()) ? 'overdue' : 'pending';
  db.prepare('INSERT INTO crm_tasks (id,title,description,type,lead_id,contact_id,deal_id,company_id,assigned_to,watchers_json,status,priority,due_date,due_time,start_date,estimated_hours,tag_array,checklist_json,recurrence_json,parent_task_id,is_subtask,page_id,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, title, description, type || 'general', lead_id, contact_id, deal_id, company_id, assigned_to, JSON.stringify(watchers_json || []), status, priority || 'normal', due_date, due_time, start_date, estimated_hours, JSON.stringify(tag_array || []), JSON.stringify(checklist_json || []), recurrence_json, parent_task_id, parent_task_id ? 1 : 0, page_id, req.admin.id, new Date().toISOString());

  // Notify assignee
  db.prepare('INSERT INTO crm_notifications (id,user_id,type,title,message,entity_type,entity_id,link) VALUES (?,?,?,?,?,?,?,?)').run(uuidv4(), assigned_to, 'task_due', 'New Task Assigned', `"${title}" — due ${due_date}`, 'task', id, `/crm/tasks/${id}`);

  db.prepare('INSERT INTO crm_activity_log (id,entity_type,entity_id,event_type,description,actor_user_id) VALUES (?,?,?,?,?,?)').run(uuidv4(), 'task', id, 'task_created', `Task "${title}" assigned to ${assigned_to}`, req.admin.id);
  res.json({ id, title, status });
});

app.put('/api/crm/tasks/:id', auth, (req, res) => {
  const { title, description, status, priority, assigned_to, due_date, due_time, start_date, estimated_hours, actual_hours, checklist_json, tag_array, recurrence_json } = req.body;
  const task = db.prepare('SELECT * FROM crm_tasks WHERE id=?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (status === 'completed' && !task.completed_at) {
    db.prepare('UPDATE crm_tasks SET completed_at=datetime("now"),completed_by=? WHERE id=?').run(req.admin.id, req.params.id);
  }
  db.prepare('UPDATE crm_tasks SET title=?,description=?,status=?,priority=?,assigned_to=?,due_date=?,due_time=?,start_date=?,estimated_hours=?,actual_hours=?,checklist_json=?,tag_array=?,recurrence_json=?,updated_at=datetime("now") WHERE id=?')
    .run(title, task.title, description, status || task.status, priority || task.priority, assigned_to || task.assigned_to, due_date || task.due_date, due_time || task.due_time, start_date || task.start_date, estimated_hours || task.estimated_hours, actual_hours || task.actual_hours, JSON.stringify(checklist_json || []), JSON.stringify(tag_array || []), recurrence_json || task.recurrence_json, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/tasks/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_tasks WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

app.post('/api/crm/tasks/:id/comments', auth, (req, res) => {
  const { comment, mentions, attachments } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_task_comments (id,task_id,user_id,comment,mentions_json,attachments_json) VALUES (?,?,?,?,?,?)').run(id, req.params.id, req.admin.id, comment, JSON.stringify(mentions || []), JSON.stringify(attachments || []));
  res.json({ id });
});

app.patch('/api/crm/tasks/:id/checklist', auth, (req, res) => {
  const { item } = req.body;
  const task = db.prepare('SELECT checklist_json FROM crm_tasks WHERE id=?').get(req.params.id);
  const checklist = JSON.parse(task.checklist_json || '[]');
  checklist.forEach(ch => { if (ch.id === item.id) ch.completed = item.completed; });
  db.prepare('UPDATE crm_tasks SET checklist_json=? WHERE id=?').run(JSON.stringify(checklist), req.params.id);
  res.json({ checklist });
});

// ── C.9 Activities ──────────────────────────────────────────

app.get('/api/crm/activities', auth, (req, res) => {
  const { entity_type, entity_id, lead_id, deal_id, contact_id, type, assigned_to, from_date, to_date } = req.query;
  let sql = 'SELECT * FROM crm_activities WHERE 1=1', params = [];
  if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
  if (entity_id) { sql += ' AND entity_id=?'; params.push(entity_id); }
  if (lead_id) { sql += ' AND lead_id=?'; params.push(lead_id); }
  if (deal_id) { sql += ' AND deal_id=?'; params.push(deal_id); }
  if (contact_id) { sql += ' AND contact_id=?'; params.push(contact_id); }
  if (type) { sql += ' AND type=?'; params.push(type); }
  if (assigned_to) { sql += ' AND assigned_to=?'; params.push(assigned_to); }
  if (from_date) { sql += ' AND created_at >= ?'; params.push(from_date); }
  if (to_date) { sql += ' AND created_at <= ?'; params.push(to_date + ' 23:59:59'); }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/crm/activities', auth, (req, res) => {
  const { type, subtype, subject, description, lead_id, contact_id, deal_id, company_id, task_id, outcome, duration_min, scheduled_at, completed_at, due_at, status, priority, assigned_to, attendee_json, page_id } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_activities (id,type,subtype,subject,description,lead_id,contact_id,deal_id,company_id,task_id,outcome,duration_min,scheduled_at,completed_at,due_at,status,priority,assigned_to,attendee_json,page_id,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, type || 'note', subtype, subject, description, lead_id, contact_id, deal_id, company_id, task_id, outcome, duration_min, scheduled_at, completed_at || (type === 'call' || type === 'meeting' ? new Date().toISOString() : null), status || 'completed', priority, assigned_to, JSON.stringify(attendee_json || []), page_id, req.admin.id, new Date().toISOString());
  res.json({ id });
});

// ── C.10 Companies ───────────────────────────────────────────

app.get('/api/crm/companies', auth, (req, res) => {
  const { search, owner_user_id, team_id } = req.query;
  let sql = 'SELECT * FROM crm_companies WHERE 1=1', params = [];
  if (search) { sql += ' AND (name LIKE ? OR domain LIKE ? OR email LIKE ?)'; params.push('%'+search+'%', '%'+search+'%', '%'+search+'%'); }
  if (owner_user_id) { sql += ' AND owner_user_id=?'; params.push(owner_user_id); }
  if (team_id) { sql += ' AND team_id=?'; params.push(team_id); }
  sql += ' ORDER BY name ASC LIMIT 100';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/crm/companies/:id', auth, (req, res) => {
  const c = db.prepare('SELECT * FROM crm_companies WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Company not found' });
  c.contacts = db.prepare('SELECT * FROM crm_contacts WHERE company_id=? ORDER BY first_name').all(req.params.id);
  c.activities = db.prepare('SELECT * FROM crm_activities WHERE company_id=? ORDER BY created_at DESC LIMIT 20').all(req.params.id);
  res.json(c);
});

app.post('/api/crm/companies', auth, (req, res) => {
  const { name, domain, logo_url, industry, size, annual_revenue, phone, email, website, description, country, state, city, postal_code, owner_user_id, team_id, custom_fields_json, tag_array } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_companies (id,name,domain,logo_url,industry,size,annual_revenue,phone,email,website,description,country,state,city,postal_code,owner_user_id,team_id,custom_fields_json,tag_array,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, name, domain, logo_url, industry, size, annual_revenue, phone, email, website, description, country, state, city, postal_code, owner_user_id, team_id, JSON.stringify(custom_fields_json || {}), JSON.stringify(tag_array || []), req.admin.id);
  res.json({ id });
});

app.put('/api/crm/companies/:id', auth, (req, res) => {
  const { name, domain, logo_url, industry, size, annual_revenue, phone, email, website, description, country, state, city, postal_code, owner_user_id, team_id, custom_fields_json, tag_array } = req.body;
  db.prepare('UPDATE crm_companies SET name=?,domain=?,logo_url=?,industry=?,size=?,annual_revenue=?,phone=?,email=?,website=?,description=?,country=?,state=?,city=?,postal_code=?,owner_user_id=?,team_id=?,custom_fields_json=?,tag_array=?,updated_at=datetime("now") WHERE id=?')
    .run(name, domain, logo_url, industry, size, annual_revenue, phone, email, website, description, country, state, city, postal_code, owner_user_id, team_id, JSON.stringify(custom_fields_json || {}), JSON.stringify(tag_array || []), req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/companies/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_companies WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.11 Contacts ───────────────────────────────────────────

app.get('/api/crm/contacts', auth, (req, res) => {
  const { search, company_id, lead_id, owner_user_id, team_id } = req.query;
  let sql = 'SELECT * FROM crm_contacts WHERE 1=1', params = [];
  if (search) { sql += ' AND (full_name LIKE ? OR email LIKE ? OR phone LIKE ?)'; params.push('%'+search+'%', '%'+search+'%', '%'+search+'%'); }
  if (company_id) { sql += ' AND company_id=?'; params.push(company_id); }
  if (lead_id) { sql += ' AND lead_id=?'; params.push(lead_id); }
  if (owner_user_id) { sql += ' AND owner_user_id=?'; params.push(owner_user_id); }
  if (team_id) { sql += ' AND team_id=?'; params.push(team_id); }
  sql += ' ORDER BY full_name ASC LIMIT 100';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/crm/contacts', auth, (req, res) => {
  const { lead_id, company_id, first_name, last_name, full_name, email, phone, mobile, job_title, department, address_json, social_json, owner_user_id, team_id, notes, tag_array, preferred_channel, timezone } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_contacts (id,lead_id,company_id,first_name,last_name,full_name,email,phone,mobile,job_title,department,address_json,social_json,owner_user_id,team_id,notes,tag_array,preferred_channel,timezone,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, lead_id, company_id, first_name, last_name, full_name || `${first_name} ${last_name}`.trim(), email, phone, mobile, job_title, department, JSON.stringify(address_json || {}), JSON.stringify(social_json || {}), owner_user_id, team_id, notes, JSON.stringify(tag_array || []), preferred_channel, timezone, new Date().toISOString());
  res.json({ id });
});

app.put('/api/crm/contacts/:id', auth, (req, res) => {
  const { first_name, last_name, full_name, email, phone, mobile, job_title, department, address_json, social_json, notes, tag_array, preferred_channel } = req.body;
  db.prepare('UPDATE crm_contacts SET first_name=?,last_name=?,full_name=?,email=?,phone=?,mobile=?,job_title=?,department=?,address_json=?,social_json=?,notes=?,tag_array=?,preferred_channel=?,updated_at=datetime("now") WHERE id=?')
    .run(first_name, last_name, full_name, email, phone, mobile, job_title, department, JSON.stringify(address_json || {}), JSON.stringify(social_json || {}), notes, JSON.stringify(tag_array || []), preferred_channel, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/contacts/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_contacts WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.12 Notes ──────────────────────────────────────────────

app.get('/api/crm/notes', auth, (req, res) => {
  const { lead_id, contact_id, deal_id, company_id } = req.query;
  let sql = 'SELECT * FROM crm_notes WHERE 1=1', params = [];
  if (lead_id) { sql += ' AND lead_id=?'; params.push(lead_id); }
  if (contact_id) { sql += ' AND contact_id=?'; params.push(contact_id); }
  if (deal_id) { sql += ' AND deal_id=?'; params.push(deal_id); }
  if (company_id) { sql += ' AND company_id=?'; params.push(company_id); }
  sql += ' ORDER BY pinned DESC, created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/crm/notes', auth, (req, res) => {
  const { content, lead_id, contact_id, deal_id, company_id, pinned, mentions, page_id } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_notes (id,content,lead_id,contact_id,deal_id,company_id,pinned,mentions_json,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, content, lead_id, contact_id, deal_id, company_id, pinned ? 1 : 0, JSON.stringify(mentions || []), req.admin.id, new Date().toISOString());
  res.json({ id });
});

app.put('/api/crm/notes/:id', auth, (req, res) => {
  const { content, pinned } = req.body;
  db.prepare('UPDATE crm_notes SET content=?,pinned=?,updated_at=datetime("now") WHERE id=?').run(content, pinned ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/notes/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_notes WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.13 Tags ───────────────────────────────────────────────

app.get('/api/crm/tags', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_tags ORDER BY name ASC').all());
});

app.post('/api/crm/tags', auth, (req, res) => {
  const { name, color, category } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_tags (id,name,color,category) VALUES (?,?,?,?)').run(id, name, color || '#6366f1', category);
  res.json({ id, name });
});

app.put('/api/crm/tags/:id', auth, (req, res) => {
  const { name, color, category } = req.body;
  db.prepare('UPDATE crm_tags SET name=?,color=?,category=? WHERE id=?').run(name, color, category, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/tags/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_tags WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.14 Custom Fields ──────────────────────────────────────

app.get('/api/crm/custom-fields', auth, (req, res) => {
  const { entity_type } = req.query;
  let sql = 'SELECT * FROM crm_custom_fields WHERE 1=1';
  if (entity_type) { sql += ' AND entity_type=?'; }
  res.json(db.prepare(sql).all(...(entity_type ? [entity_type] : [])).filter(f => f.active));
});

app.post('/api/crm/custom-fields', auth, (req, res) => {
  const { entity_type, name, label, field_type, options_json, default_value, placeholder, help_text, is_required, is_unique, show_in_list } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_custom_fields (id,entity_type,name,label,field_type,options_json,default_value,placeholder,help_text,is_required,is_unique,show_in_list,active) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)').run(id, entity_type, name, label, field_type, JSON.stringify(options_json || []), default_value, placeholder, help_text, is_required ? 1 : 0, is_unique ? 1 : 0, show_in_list ? 1 : 0);
  res.json({ id });
});

app.put('/api/crm/custom-fields/:id', auth, (req, res) => {
  const { label, field_type, options_json, default_value, placeholder, help_text, is_required, is_unique, show_in_list, active } = req.body;
  db.prepare('UPDATE crm_custom_fields SET label=?,field_type=?,options_json=?,default_value=?,placeholder=?,help_text=?,is_required=?,is_unique=?,show_in_list=?,active=? WHERE id=?').run(label, field_type, JSON.stringify(options_json || []), default_value, placeholder, help_text, is_required ? 1 : 0, is_unique ? 1 : 0, show_in_list ? 1 : 0, active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/custom-fields/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_custom_fields WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.15 Calendar Events ────────────────────────────────────

app.get('/api/crm/calendar', auth, (req, res) => {
  const { from, to, user_id, lead_id, status } = req.query;
  let sql = 'SELECT * FROM crm_calendar_events WHERE 1=1', params = [];
  if (from) { sql += ' AND start_at >= ?'; params.push(from); }
  if (to) { sql += ' AND end_at <= ?'; params.push(to); }
  if (user_id) { sql += ' AND organizer_id=?'; params.push(user_id); }
  if (lead_id) { sql += ' AND lead_id=?'; params.push(lead_id); }
  if (status) { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY start_at ASC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/crm/calendar/:id', auth, (req, res) => {
  const event = db.prepare('SELECT * FROM crm_calendar_events WHERE id=?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found' });
  res.json(event);
});

app.post('/api/crm/calendar', auth, (req, res) => {
  const { title, description, type, start_at, end_at, timezone, all_day, location, meeting_url, meeting_provider, lead_id, contact_id, deal_id, company_id, task_id, organizer_id, attendees_json, reminders_json, recurrence_json, status, visibility, booking_id, page_id } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_calendar_events (id,title,description,type,start_at,end_at,timezone,all_day,location,meeting_url,meeting_provider,lead_id,contact_id,deal_id,company_id,task_id,organizer_id,attendees_json,reminders_json,recurrence_json,status,visibility,booking_id,page_id,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, title, description, type || 'meeting', start_at, end_at, timezone || 'UTC', all_day ? 1 : 0, location, meeting_url, meeting_provider, lead_id, contact_id, deal_id, company_id, task_id, organizer_id || req.admin.id, JSON.stringify(attendees_json || []), JSON.stringify(reminders_json || []), recurrence_json, status || 'scheduled', visibility || 'private', booking_id, page_id, req.admin.id, new Date().toISOString());

  // If linked to a booking, update the booking with the meet link
  if (booking_id) {
    const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(booking_id);
    if (booking) {
      db.prepare('UPDATE bookings SET meet_link=?,status="confirmed" WHERE id=?').run(meeting_url, booking_id);
    }
  }

  res.json({ id });
});

app.put('/api/crm/calendar/:id', auth, (req, res) => {
  const { title, description, type, start_at, end_at, timezone, all_day, location, meeting_url, meeting_provider, status, attendees_json, reminders_json } = req.body;
  db.prepare('UPDATE crm_calendar_events SET title=?,description=?,type=?,start_at=?,end_at=?,timezone=?,all_day=?,location=?,meeting_url=?,meeting_provider=?,status=?,attendees_json=?,reminders_json=?,updated_at=datetime("now") WHERE id=?')
    .run(title, description, type, start_at, end_at, timezone, all_day ? 1 : 0, location, meeting_url, meeting_provider, status, JSON.stringify(attendees_json || []), JSON.stringify(reminders_json || []), req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/calendar/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_calendar_events WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Book a meeting from calendar (PUBLIC endpoint for landing pages)
app.post('/api/crm/calendar/book', async (req, res) => {
  const { lead_name, lead_email, lead_phone, event_title, start_at, end_at, event_id, page_id, notes } = req.body;
  const event = db.prepare('SELECT * FROM crm_calendar_events WHERE id=?').get(event_id);
  if (!event) return res.status(404).json({ error: 'Calendar event not found' });

  const meetLink = event.meeting_url || await createMeetLink(event_title || 'Meeting');
  const id = uuidv4();

  // Create booking
  db.prepare('INSERT INTO bookings (id,page_id,service_id,visitor_name,visitor_email,visitor_phone,date,time_slot,duration_min,notes,meet_link) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, page_id, null, lead_name, lead_email, lead_phone, start_at.split('T')[0], start_at.split('T')[1]?.substring(0,5) || '', Math.round((new Date(end_at) - new Date(start_at)) / 60000), notes || '', meetLink);

  // Link to event
  db.prepare('UPDATE crm_calendar_events SET booking_id=? WHERE id=?').run(id, event_id);

  // Update calendar event status
  db.prepare('UPDATE crm_calendar_events SET status="confirmed" WHERE id=?').run(event_id);

  // Send confirmation email
  try {
    const page = db.prepare('SELECT title FROM pages WHERE id=?').get(page_id);
    await sendEmail({
      to: lead_email,
      subject: `Meeting Confirmed – ${event_title || 'BookMe'}`,
      html: `<h2>Meeting Confirmed!</h2><p>Hi ${lead_name},</p><p>Your meeting "<strong>${event_title}</strong>" is confirmed for <strong>${start_at}</strong>.</p>
             <p>Join: <a href="${meetLink}">${meetLink}</a></p><p>See you!</p>`
    });
  } catch (e) {}

  // Notify admin/agent via WhatsApp
  try {
    const waRow = db.prepare('SELECT phone_number FROM whatsapp_accounts WHERE page_id=? AND active=1 LIMIT 1').get(page_id);
    if (waRow?.phone_number) {
      await sendWhatsApp({ phone: waRow.phone_number, pageId: page_id, message: `📅 Meeting Booked!\n${lead_name} booked "${event_title}"\n${start_at}\nLink: ${meetLink}` });
    }
  } catch (e) {}

  res.json({ id, meet_link: meetLink });
});

// ── C.16 Reminders ──────────────────────────────────────────

app.get('/api/crm/reminders', auth, (req, res) => {
  const { user_id, entity_type, entity_id, status } = req.query;
  let sql = 'SELECT * FROM crm_reminders WHERE 1=1', params = [];
  if (user_id) { sql += ' AND user_id=?'; params.push(user_id); }
  if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
  if (entity_id) { sql += ' AND entity_id=?'; params.push(entity_id); }
  if (status) { sql += ' AND status=?'; params.push(status); }
  else { sql += ' AND remind_at >= datetime("now")'; }
  sql += ' ORDER BY remind_at ASC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/crm/reminders', auth, (req, res) => {
  const { entity_type, entity_id, user_id, remind_at, channel, message } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_reminders (id,entity_type,entity_id,user_id,remind_at,channel,message,status,created_by) VALUES (?,?,?,?,?,?,?,?,?)').run(id, entity_type, entity_id, user_id, remind_at, channel || 'inapp', message, 'pending', req.admin.id);
  res.json({ id });
});

app.patch('/api/crm/reminders/:id', auth, (req, res) => {
  const { status, snooze_until } = req.body;
  db.prepare('UPDATE crm_reminders SET status=?,snooze_until=? WHERE id=?').run(status, snooze_until, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/reminders/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_reminders WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.17 In-App Notifications ───────────────────────────────

app.get('/api/crm/notifications', auth, (req, res) => {
  const user = db.prepare('SELECT id FROM crm_users WHERE id=?').get(req.admin.id);
  const uid = user?.id || req.admin.id;
  res.json(db.prepare('SELECT * FROM crm_notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100').all(uid));
});

app.patch('/api/crm/notifications/:id/read', auth, (req, res) => {
  db.prepare('UPDATE crm_notifications SET read_at=datetime("now") WHERE id=?').run(req.params.id);
  res.json({ message: 'Marked read' });
});

app.patch('/api/crm/notifications/read-all', auth, (req, res) => {
  db.prepare('UPDATE crm_notifications SET read_at=datetime("now") WHERE user_id=? AND read_at IS NULL').run(req.admin.id);
  res.json({ message: 'All marked read' });
});

app.delete('/api/crm/notifications/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_notifications WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.18 Segments ───────────────────────────────────────────

app.get('/api/crm/segments', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_segments ORDER BY name ASC').all());
});

app.post('/api/crm/segments', auth, (req, res) => {
  const { name, description, entity_type, filters_json } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_segments (id,name,description,entity_type,filters_json,is_dynamic,created_by) VALUES (?,?,?,?,?,1,?)').run(id, name, description, entity_type, JSON.stringify(filters_json || {}), req.admin.id);
  res.json({ id });
});

app.put('/api/crm/segments/:id', auth, (req, res) => {
  const { name, description, filters_json, is_dynamic } = req.body;
  db.prepare('UPDATE crm_segments SET name=?,description=?,filters_json=?,is_dynamic=? WHERE id=?').run(name, description, JSON.stringify(filters_json || {}), is_dynamic ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/segments/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_segments WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Segment count (dynamic)
app.get('/api/crm/segments/:id/count', auth, (req, res) => {
  const seg = db.prepare('SELECT * FROM crm_segments WHERE id=?').get(req.params.id);
  if (!seg) return res.status(404).json({ error: 'Segment not found' });
  const filters = JSON.parse(seg.filters_json || '{}');
  let sql = `SELECT count(*) as c FROM crm_${seg.entity_type}s WHERE 1=1`;
  const params = [];
  Object.entries(filters).forEach(([k, v]) => {
    if (v && v !== '' && v !== 'all') {
      if (Array.isArray(v)) {
        sql += ` AND ${k} IN (${v.map(() => '?').join(',')})`;
        params.push(...v);
      } else {
        sql += ` AND ${k} = ?`;
        params.push(v);
      }
    }
  });
  const count = db.prepare(sql).get(...params).c;
  res.json({ count });
});

// ── C.19 Distribution Rules ─────────────────────────────────

app.get('/api/crm/distribution-rules', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_distribution_rules ORDER BY priority DESC').all());
});

app.put('/api/crm/distribution-rules/:id', auth, (req, res) => {
  const { name, active, strategy, config_json, conditions_json, priority } = req.body;
  db.prepare('UPDATE crm_distribution_rules SET name=?,active=?,strategy=?,config_json=?,conditions_json=?,priority=? WHERE id=?').run(name, active ? 1 : 0, strategy, JSON.stringify(config_json || {}), JSON.stringify(conditions_json || {}), priority, req.params.id);
  res.json({ message: 'Updated' });
});

// ── C.20 Saved Views ────────────────────────────────────────

app.get('/api/crm/views', auth, (req, res) => {
  const { entity_type } = req.query;
  let sql = 'SELECT * FROM crm_saved_views WHERE user_id=?', params = [req.admin.id];
  if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/crm/views', auth, (req, res) => {
  const { entity_type, name, filters_json, columns_json, sort_json, is_default, is_shared } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_saved_views (id,user_id,entity_type,name,filters_json,columns_json,sort_json,is_default,is_shared) VALUES (?,?,?,?,?,?,?,?,?)').run(id, req.admin.id, entity_type, name, JSON.stringify(filters_json || {}), JSON.stringify(columns_json || []), JSON.stringify(sort_json || {}), is_default ? 1 : 0, is_shared ? 1 : 0);
  res.json({ id });
});

app.put('/api/crm/views/:id', auth, (req, res) => {
  const { name, filters_json, columns_json, sort_json, is_default, is_shared } = req.body;
  db.prepare('UPDATE crm_saved_views SET name=?,filters_json=?,columns_json=?,sort_json=?,is_default=?,is_shared=? WHERE id=?').run(name, JSON.stringify(filters_json || {}), JSON.stringify(columns_json || []), JSON.stringify(sort_json || {}), is_default ? 1 : 0, is_shared ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/views/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_saved_views WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.21 CRM Dashboard ──────────────────────────────────────

app.get('/api/crm/dashboard', auth, (req, res) => {
  const user_id = req.admin.id;

  // Leads overview
  const totalLeads = db.prepare('SELECT count(*) as c FROM crm_leads').get().c;
  const newLeadsToday = db.prepare('SELECT count(*) as c FROM crm_leads WHERE date(created_at)=date("now")').get().c;
  const hotLeads = db.prepare('SELECT count(*) as c FROM crm_leads WHERE score_grade IN ("hot","very_hot")').get().c;
  const leadsByStage = db.prepare('SELECT lcs.name, count(*) as cnt FROM crm_leads l JOIN crm_lifecycle_stages lcs ON l.lifecycle_stage_id=lcs.id GROUP BY l.lifecycle_stage_id').all();

  // Deals overview
  const totalDeals = db.prepare('SELECT count(*) as c FROM crm_deals').get().c;
  const openDeals = db.prepare('SELECT count(*) as c FROM crm_deals WHERE status="open"').get().c;
  const wonDeals = db.prepare('SELECT count(*) as c FROM crm_deals WHERE status="won"').get().c;
  const totalPipeline = db.prepare('SELECT sum(amount) as s FROM crm_deals WHERE status="open"').get().s || 0;
  const totalWeighted = db.prepare('SELECT sum(weighted_amount) as s FROM crm_deals WHERE status="open"').get().s || 0;
  const avgDealSize = wonDeals > 0 ? (db.prepare('SELECT sum(amount) as s FROM crm_deals WHERE status="won"').get().s || 0) / wonDeals : 0;

  // Pipeline breakdown
  const pipelineStats = db.prepare(`
    SELECT p.name as pipeline_name, s.name as stage_name, s.color, count(*) as cnt, sum(d.amount) as total
    FROM crm_deals d
    JOIN crm_pipelines p ON d.pipeline_id=p.id
    JOIN crm_pipeline_stages s ON d.stage_id=s.id
    WHERE d.status='open'
    GROUP BY d.stage_id
    ORDER BY s.display_order
  `).all();

  // Tasks overview
  const myTasks = db.prepare('SELECT count(*) as c FROM crm_tasks WHERE assigned_to=? AND status NOT IN ("completed","cancelled")').get(user_id).c;
  const overdueTasks = db.prepare('SELECT count(*) as c FROM crm_tasks WHERE status NOT IN ("completed","cancelled") AND due_date < date("now")').get().c;
  const completedTasks = db.prepare('SELECT count(*) as c FROM crm_tasks WHERE status="completed" AND date(completed_at)=date("now")').get().c;
  const taskStats = db.prepare('SELECT status, count(*) as cnt FROM crm_tasks GROUP BY status').all();

  // Activities today
  const todayActivities = db.prepare('SELECT type, count(*) as cnt FROM crm_activities WHERE date(created_at)=date("now") GROUP BY type').all();

  // Top performers (revenue)
  const topPerformers = db.prepare(`
    SELECT u.name, u.avatar_url, count(d.id) as deals, sum(d.amount) as revenue
    FROM crm_deals d
    JOIN crm_users u ON d.owner_user_id=u.id
    WHERE d.status="won" AND d.closed_at >= date("now","-30 days")
    GROUP BY d.owner_user_id
    ORDER BY revenue DESC
    LIMIT 5
  `).all();

  // Conversion stats
  const conversionRate = totalLeads > 0 ? ((wonDeals / totalLeads) * 100).toFixed(1) : 0;
  const winRate = openDeals + wonDeals > 0 ? ((wonDeals / (openDeals + wonDeals)) * 100).toFixed(1) : 0;

  // Lead sources breakdown
  const leadSources = db.prepare(`
    SELECT ls.name, ls.color, count(l.id) as cnt, sum(l.estimated_value) as total_value
    FROM crm_leads l
    LEFT JOIN crm_lead_sources ls ON l.source_id=ls.id
    GROUP BY l.source_id
    ORDER BY cnt DESC
    LIMIT 10
  `).all();

  // Recent activity
  const recentActivity = db.prepare(`
    SELECT cal.entity_type, cal.event_type, cal.description, cal.actor_user_id, u.name as actor_name, cal.created_at
    FROM crm_activity_log cal
    LEFT JOIN crm_users u ON cal.actor_user_id=u.id
    ORDER BY cal.created_at DESC LIMIT 20
  `).all();

  // Unread notifications
  const unreadNotif = db.prepare('SELECT count(*) as c FROM crm_notifications WHERE user_id=? AND read_at IS NULL').get(user_id).c;

  res.json({
    leads: { total: totalLeads, newToday: newLeadsToday, hot: hotLeads, byStage: leadsByStage, sources: leadSources },
    deals: { total: totalDeals, open: openDeals, won: wonDeals, pipelineValue: totalPipeline, weightedValue: totalWeighted, avgDealSize: avgDealSize, conversionRate: conversionRate, winRate: winRate, pipelineStats },
    tasks: { myTasks, overdue: overdueTasks, completedToday: completedTasks, stats: taskStats },
    activities: { today: todayActivities },
    performers: topPerformers,
    recentActivity,
    notifications: { unread: unreadNotif }
  });
});

// ── C.22 Activity Log ───────────────────────────────────────

app.get('/api/crm/activity-log', auth, (req, res) => {
  const { entity_type, entity_id, actor_user_id, from_date, to_date } = req.query;
  let sql = 'SELECT * FROM crm_activity_log WHERE 1=1', params = [];
  if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
  if (entity_id) { sql += ' AND entity_id=?'; params.push(entity_id); }
  if (actor_user_id) { sql += ' AND actor_user_id=?'; params.push(actor_user_id); }
  if (from_date) { sql += ' AND created_at >= ?'; params.push(from_date); }
  if (to_date) { sql += ' AND created_at <= ?'; params.push(to_date + ' 23:59:59'); }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

// ── C.23 Web Leads (from landing page forms → CRM) ───────────

app.post('/api/crm/web-leads', async (req, res) => {
  const { first_name, last_name, email, phone, company, job_title, message, form_data_json, page_id, utm_json } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_web_leads (id,page_id,first_name,last_name,email,phone,company,job_title,message,form_data_json,utm_json,ip_address,user_agent,referrer,landing_url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, page_id, first_name, last_name, email, phone, company, job_title, message, JSON.stringify(form_data_json || {}), JSON.stringify(utm_json || {}), req.ip, req.headers['user-agent'], req.headers.referer, req.body.landing_url || '');
  res.json({ id });
});

app.get('/api/crm/web-leads', auth, (req, res) => {
  const { processed, page_id } = req.query;
  let sql = 'SELECT * FROM crm_web_leads WHERE 1=1', params = [];
  if (processed !== undefined) { sql += ' AND processed=?'; params.push(processed ? 1 : 0); }
  if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
  sql += ' ORDER BY created_at DESC LIMIT 100';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/crm/web-leads/:id/process', auth, (req, res) => {
  const { action } = req.body; // 'create_lead','ignore'
  const webLead = db.prepare('SELECT * FROM crm_web_leads WHERE id=?').get(req.params.id);
  if (!webLead) return res.status(404).json({ error: 'Web lead not found' });

  if (action === 'create_lead') {
    const defaultStatus = db.prepare('SELECT id FROM crm_lead_statuses WHERE name="New" LIMIT 1').get()?.id;
    const defaultSource = db.prepare('SELECT id FROM crm_lead_sources WHERE name="Website" LIMIT 1').get()?.id;
    const formData = JSON.parse(webLead.form_data_json || '{}');
    const leadId = uuidv4();
    db.prepare('INSERT INTO crm_leads (id,first_name,last_name,full_name,email,phone,company,job_title,source_id,status_id,lifecycle_stage_id,page_id,tags_json,utm_source,utm_medium,utm_campaign,source_detail,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(leadId, webLead.first_name, webLead.last_name, `${webLead.first_name||''} ${webLead.last_name||''}`.trim(), webLead.email, webLead.phone, webLead.company, webLead.job_title, defaultSource, defaultStatus, 'lead', webLead.page_id, JSON.stringify(['web_form']), webLead.utm_source, webLead.utm_medium, webLead.utm_campaign, 'Web Form', req.admin.id);
    db.prepare('UPDATE crm_web_leads SET processed=1,lead_id=? WHERE id=?').run(leadId, req.params.id);
    db.prepare('INSERT INTO crm_notifications (id,user_id,type,title,message,entity_type,entity_id) VALUES (?,?,?,?,?,?,?)').run(uuidv4(), req.admin.id, 'lead_captured', 'New Web Lead', `Form submission from ${webLead.email}`, 'lead', leadId);
  } else {
    db.prepare('UPDATE crm_web_leads SET processed=1 WHERE id=?').run(req.params.id);
  }
  res.json({ message: 'Processed' });
});

// ── C.24 Saved Views & Dashboard Layout ─────────────────────

app.post('/api/crm/dashboard-layout', auth, (req, res) => {
  const { layout_json, is_default } = req.body;
  const existing = db.prepare('SELECT id FROM crm_dashboards WHERE user_id=?').get(req.admin.id);
  if (existing) {
    db.prepare('UPDATE crm_dashboards SET layout_json=?,is_default=?,updated_at=datetime("now") WHERE id=?').run(JSON.stringify(layout_json), is_default ? 1 : 0, existing.id);
  } else {
    db.prepare('INSERT INTO crm_dashboards (id,user_id,name,layout_json,is_default) VALUES (?,?,?,?,?)').run(uuidv4(), req.admin.id, 'My Dashboard', JSON.stringify(layout_json), 1);
  }
  res.json({ message: 'Layout saved' });
});

app.get('/api/crm/dashboard-layout', auth, (req, res) => {
  const layout = db.prepare('SELECT * FROM crm_dashboards WHERE user_id=? LIMIT 1').get(req.admin.id);
  res.json(layout || { layout_json: {} });
});

// ── C.25 Webhooks (Outbound CRM) ────────────────────────────

app.get('/api/crm/webhooks', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_webhooks').all());
});

app.post('/api/crm/webhooks', auth, (req, res) => {
  const { name, url, secret, events, headers_json, retry_count, timeout_ms } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_webhooks (id,name,url,secret,events,headers_json,retry_count,timeout_ms,created_by) VALUES (?,?,?,?,?,?,?,?,?)').run(id, name, url, secret, JSON.stringify(events || []), JSON.stringify(headers_json || {}), retry_count || 3, timeout_ms || 30000, req.admin.id);
  res.json({ id });
});

app.put('/api/crm/webhooks/:id', auth, (req, res) => {
  const { name, url, secret, events, headers_json, retry_count, timeout_ms, active } = req.body;
  db.prepare('UPDATE crm_webhooks SET name=?,url=?,secret=?,events=?,headers_json=?,retry_count=?,timeout_ms=?,active=? WHERE id=?').run(name, url, secret, JSON.stringify(events || []), JSON.stringify(headers_json || {}), retry_count || 3, timeout_ms || 30000, active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/webhooks/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_webhooks WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.26 Reports ────────────────────────────────────────────

app.get('/api/crm/reports', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_reports ORDER BY name ASC').all());
});

app.post('/api/crm/reports', auth, (req, res) => {
  const { name, description, entity_type, config_json, chart_type, schedule, recipients_json } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_reports (id,name,description,entity_type,config_json,chart_type,schedule,recipients_json,created_by) VALUES (?,?,?,?,?,?,?,?,?)').run(id, name, description, entity_type, JSON.stringify(config_json || {}), chart_type || 'table', schedule, JSON.stringify(recipients_json || []), req.admin.id);
  res.json({ id });
});

app.get('/api/crm/reports/:id/run', auth, (req, res) => {
  const report = db.prepare('SELECT * FROM crm_reports WHERE id=?').get(req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  const config = JSON.parse(report.config_json || '{}');
  const entity = report.entity_type;
  const table = `crm_${entity}s`;
  let sql = `SELECT * FROM ${table} WHERE 1=1`;
  const params = [];
  if (config.filters) {
    Object.entries(config.filters).forEach(([k, v]) => {
      if (v && v !== '') { sql += ` AND ${k}=?`; params.push(v); }
    });
  }
  if (config.from_date) { sql += ` AND created_at >= ?`; params.push(config.from_date); }
  if (config.to_date) { sql += ` AND created_at <= ?`; params.push(config.to_date + ' 23:59:59'); }
  sql += ` LIMIT 500`;
  const data = db.prepare(sql).all(...params);
  const count = data.length;
  db.prepare('UPDATE crm_reports SET last_run_at=datetime("now") WHERE id=?').run(req.params.id);
  res.json({ data, count, columns: Object.keys(data[0] || {}), report: { name: report.name, chart_type: report.chart_type } });
});

app.put('/api/crm/reports/:id', auth, (req, res) => {
  const { name, description, config_json, chart_type, schedule, recipients_json } = req.body;
  db.prepare('UPDATE crm_reports SET name=?,description=?,config_json=?,chart_type=?,schedule=?,recipients_json=?,updated_at=datetime("now") WHERE id=?').run(name, description, JSON.stringify(config_json || {}), chart_type, schedule, JSON.stringify(recipients_json || []), req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/reports/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_reports WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.27 CRM Search ─────────────────────────────────────────

app.get('/api/crm/search', auth, (req, res) => {
  const q = req.query.q;
  if (!q) return res.json([]);
  const s = '%' + q + '%';
  const results = {};
  results.leads = db.prepare('SELECT id,full_name,email,company,score_grade FROM crm_leads WHERE full_name LIKE ? OR email LIKE ? OR company LIKE ? OR phone LIKE ? LIMIT 10').all(s, s, s, s);
  results.deals = db.prepare('SELECT id,name,amount,status FROM crm_deals WHERE name LIKE ? OR description LIKE ? LIMIT 10').all(s, s);
  results.companies = db.prepare('SELECT id,name,domain,industry FROM crm_companies WHERE name LIKE ? OR domain LIKE ? LIMIT 10').all(s, s);
  results.contacts = db.prepare('SELECT id,full_name,email,job_title FROM crm_contacts WHERE full_name LIKE ? OR email LIKE ? LIMIT 10').all(s, s);
  res.json(results);
});

// ── C.28 CRM Audit Log ─────────────────────────────────────

app.get('/api/crm/audit-log', auth, (req, res) => {
  const { actor_user_id, entity_type, entity_id, from_date, to_date } = req.query;
  let sql = 'SELECT * FROM crm_audit_log WHERE 1=1', params = [];
  if (actor_user_id) { sql += ' AND actor_user_id=?'; params.push(actor_user_id); }
  if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
  if (entity_id) { sql += ' AND entity_id=?'; params.push(entity_id); }
  if (from_date) { sql += ' AND created_at >= ?'; params.push(from_date); }
  if (to_date) { sql += ' AND created_at <= ?'; params.push(to_date + ' 23:59:59'); }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

// Helper to log CRM audit
function crmAudit(actorUserId, action, entityType, entityId, details) {
  db.prepare('INSERT INTO crm_audit_log (id,actor_user_id,action,entity_type,entity_id,details) VALUES (?,?,?,?,?,?)').run(uuidv4(), actorUserId, action, entityType, entityId, details);
}

// Override the existing logAudit to also write to CRM audit
const _origLogAudit = logAudit;

// ── C.29 Distribution (Round-robin, etc.) ───────────────────

app.post('/api/crm/distribute-lead', auth, (req, res) => {
  const { lead_id, rule_id } = req.body;
  const rules = db.prepare('SELECT * FROM crm_distribution_rules WHERE active=1 ORDER BY priority DESC LIMIT 1').get();
  if (!rules) return res.status(400).json({ error: 'No active distribution rules' });
  const config = JSON.parse(rules.config_json || '{}');
  let targetUserId = null;

  switch (rules.strategy) {
    case 'round_robin': {
      const userIds = config.user_ids || db.prepare('SELECT id FROM crm_users WHERE role IN ("sales_agent","admin","super_admin") AND status="active"').all().map(u => u.id);
      if (!userIds.length) return res.status(400).json({ error: 'No agents available' });
      const lastAssign = db.prepare('SELECT to_user FROM crm_lead_assignment_history WHERE assigned_at >= date("now","-7 days") ORDER BY assigned_at DESC LIMIT 1').get();
      const lastIdx = userIds.indexOf(lastAssign?.to_user);
      const nextIdx = (lastIdx + 1) % userIds.length;
      targetUserId = userIds[nextIdx];
      break;
    }
    case 'load_balanced': {
      const maxPer = config.max_open_per_user || 20;
      const agents = db.prepare(`SELECT id FROM crm_users WHERE role IN ('sales_agent','admin','super_admin') AND status='active' ORDER BY (SELECT count(*) FROM crm_leads WHERE owner_user_id=crm_users.id AND status_id NOT IN ('converted','unqualified')) ASC`).all();
      if (!agents.length) return res.status(400).json({ error: 'No agents available' });
      targetUserId = agents[0].id;
      break;
    }
    case 'by_score': {
      targetUserId = config.senior_user_id;
      break;
    }
  }

  if (targetUserId) {
    db.prepare('UPDATE crm_leads SET owner_user_id=?,updated_at=datetime("now") WHERE id=?').run(targetUserId, lead_id);
    db.prepare('INSERT INTO crm_lead_assignment_history (id,lead_id,to_user,assigned_by,reason,rule_id) VALUES (?,?,?,?,?,?)').run(uuidv4(), lead_id, targetUserId, req.admin.id, `Auto: ${rules.strategy}`, rule_id || rules.id);
  }
  res.json({ user_id: targetUserId });
});

// ── C.30 Targets ────────────────────────────────────────────

app.get('/api/crm/targets', auth, (req, res) => {
  const { user_id, team_id, period } = req.query;
  let sql = 'SELECT * FROM crm_targets WHERE 1=1', params = [];
  if (user_id) { sql += ' AND user_id=?'; params.push(user_id); }
  if (team_id) { sql += ' AND team_id=?'; params.push(team_id); }
  if (period) { sql += ' AND period=?'; params.push(period); }
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/crm/targets', auth, (req, res) => {
  const { user_id, team_id, metric, period, period_start, period_end, target_value, currency } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_targets (id,user_id,team_id,metric,period,period_start,period_end,target_value,actual_value,currency,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(id, user_id, team_id, metric, period, period_start, period_end, target_value, 0, currency || 'USD', req.admin.id);
  res.json({ id });
});

app.put('/api/crm/targets/:id', auth, (req, res) => {
  const { target_value, actual_value } = req.body;
  db.prepare('UPDATE crm_targets SET target_value=?,actual_value=? WHERE id=?').run(target_value, actual_value, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/crm/targets/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_targets WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.31 Inbound web-lead router (auto-process) ─────────────

// ── C.32 CRM Admin ──────────────────────────────────────────

app.get('/api/crm/settings', auth, (req, res) => {
  const settings = db.prepare('SELECT key,value FROM settings').all();
  const obj = {};
  settings.forEach(s => obj[s.key] = s.value);
  res.json(obj);
});

app.put('/api/crm/settings', auth, (req, res) => {
  const entries = Object.entries(req.body);
  const del = db.prepare('DELETE FROM settings');
  del.run();
  const ins = db.prepare('INSERT INTO settings (key,value) VALUES (?,?)');
  entries.forEach(([k, v]) => ins.run(k, String(v)));
  res.json({ message: 'Settings saved' });
});

// ── C.33 File Attachments ───────────────────────────────────

app.post('/api/crm/attachments', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const { entity_type, entity_id } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO crm_attachments (id,filename,original_name,mime_type,size_bytes,url,entity_type,entity_id,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)').run(id, req.file.filename, req.file.originalname, req.file.mimetype, req.file.size, `/uploads/${req.file.filename}`, entity_type, entity_id, req.admin.id);
  res.json({ id, url: `/uploads/${req.file.filename}` });
});

app.get('/api/crm/attachments', auth, (req, res) => {
  const { entity_type, entity_id } = req.query;
  let sql = 'SELECT * FROM crm_attachments WHERE 1=1', params = [];
  if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
  if (entity_id) { sql += ' AND entity_id=?'; params.push(entity_id); }
  res.json(db.prepare(sql).all(...params));
});

app.delete('/api/crm/attachments/:id', auth, (req, res) => {
  db.prepare('DELETE FROM crm_attachments WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── C.34 Dashboards (saved) ─────────────────────────────────

app.get('/api/crm/dashboards', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM crm_dashboards ORDER BY created_at DESC').all());
});

// ── C.35 Broadcast notifications to all users ───────────────

app.post('/api/crm/notifications/broadcast', auth, (req, res) => {
  const { title, message, link, priority, roles } = req.body;
  const users = db.prepare('SELECT id FROM crm_users WHERE status="active"').all();
  const ins = db.prepare('INSERT INTO crm_notifications (id,user_id,type,title,message,link,priority) VALUES (?,?,?,?,?,?,?)');
  users.forEach(u => ins.run(uuidv4(), u.id, 'custom', title, message, link, priority || 'normal'));
  res.json({ sent: users.length });
});

// ============================================================
//  v2.0 ENHANCEMENT PATCHES
//  Modular feature add-ons: bookings, payments, WhatsApp, analytics
// ============================================================

const patchesDir = path.join(__dirname, 'patches');
if (fs.existsSync(patchesDir)) {
  ['payment-integration.js', 'booking-enhancements.js', 'whatsapp-enhancements.js', 'analytics-dashboard.js', 'communication-hub.js', 'omnichannel-hub.js', 'omnichannel-communication.js', 'calendar-scheduling.js', 'landing-page-engine.js', 'meeting-integrations.js', 'ecommerce-suite.js', 'marketing-automation.js', 'customer-pipeline.js', 'mobile-api.js', 'public-api.js', 'advanced-search.js', 'webhook-retry-engine.js', 'voip-funnel-blog.js', 'security-layer.js', 'reporting-export.js', 'api-integrations.js', 'security-enhancements.js', 'industry-templates.js', 'inventory-warehouse.js', 'pos-system.js', 'crm-customization.js', 'sales-marketing.js', 'pharma-domain.js', 'pharma-booking.js', 'security-hardening.js', 'industry-booking.js', 'social-media-integration.js', 'social-media-advanced.js', 'ecommerce-full-suite.js', 'seo-suite.js', 'analytics-advanced.js', 'advanced-scheduler.js', 'ai-automation.js', 'compliance-suite.js', 'crm-system.js', 'deployment-infrastructure.js', 'i18n-pwa.js', 'performance-security-suite.js', 'shipment-logistics.js', 'video-conferencing.js', 'google-business-integration.js', 'microsoft-365-integration.js', 'cloud-storage.js', 'workflow-engine.js'].forEach(patch => {
    try {
      const filePath = path.join(patchesDir, patch);
      if (fs.existsSync(filePath)) {
        console.log(`  📦 Loading patch: ${patch}`);
        require(filePath);
      }
    } catch (err) {
      console.error(`  ⚠️  Failed to load patch ${patch}:`, err.message);
    }
  });
}

module.exports = { app, server };
