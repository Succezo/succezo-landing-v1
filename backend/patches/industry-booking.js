/**
 * Industry Booking Module — BookMe Landing Platform
 *
 * Provides a generic, multi-industry booking layer. Booking types, availability
 * windows, customer fields, pricing, and resource scheduling are driven by
 * industry_key so the same endpoints power healthcare, real-estate, education,
 * automotive, hospitality, beauty, legal, government, and banking use-cases.
 *
 * Vars in scope: app, db, uuidv4, auth, audit, sendEmail, sendWhatsApp, broadcast
 *
 * Usage:
 *   const industryBooking = require('./backend/patches/industry-booking');
 *   industryBooking.schema();
 *   industryBooking.init(app);
 */

// ──────────────────────────────────────────────────────────────────────
// schema() — three tables: booking_types, bookings, resources
// ──────────────────────────────────────────────────────────────────────
function schema() {
  const SCHEMA = `
    CREATE TABLE IF NOT EXISTS industry_booking_types (
      id                TEXT PRIMARY KEY,
      industry_key      TEXT NOT NULL,
      booking_type      TEXT NOT NULL,
      display_name      TEXT NOT NULL,
      duration_minutes  INTEGER DEFAULT 30,
      buffer_minutes    INTEGER DEFAULT 5,
      requires_staff    INTEGER DEFAULT 1,
      max_advance_days  INTEGER DEFAULT 30,
      price             REAL DEFAULT 0,
      currency          TEXT DEFAULT 'INR',
      custom_fields     TEXT DEFAULT '[]',
      active            INTEGER DEFAULT 1,
      created_at        TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS industry_bookings (
      id                  TEXT PRIMARY KEY,
      industry_key        TEXT NOT NULL,
      booking_type        TEXT NOT NULL,
      customer_id         TEXT,
      customer_name       TEXT,
      customer_phone      TEXT,
      customer_email      TEXT,
      staff_id            TEXT,
      resource_id         TEXT,
      booking_date        TEXT NOT NULL,
      booking_time        TEXT NOT NULL,
      duration_minutes    INTEGER DEFAULT 30,
      status              TEXT DEFAULT 'pending'
                           CHECK(status IN ('pending','confirmed','completed','cancelled','no_show','waitlist')),
      notes               TEXT DEFAULT '',
      industry_metadata   TEXT DEFAULT '{}',
      price               REAL DEFAULT 0,
      payment_status      TEXT DEFAULT 'pending'
                           CHECK(payment_status IN ('pending','partial','paid','refunded','failed')),
      reminder_sent       INTEGER DEFAULT 0,
      followup_required   INTEGER DEFAULT 0,
      followup_date       TEXT,
      created_at          TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS industry_resources (
      id              TEXT PRIMARY KEY,
      industry_key    TEXT NOT NULL,
      resource_type   TEXT NOT NULL,
      resource_name   TEXT NOT NULL,
      capacity        INTEGER DEFAULT 1,
      hourly_rate     REAL DEFAULT 0,
      metadata        TEXT DEFAULT '{}',
      active          INTEGER DEFAULT 1,
      created_at      TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_industry_bookings_industry_date
      ON industry_bookings(industry_key, booking_date);
    CREATE INDEX IF NOT EXISTS idx_industry_bookings_type
      ON industry_bookings(booking_type);
    CREATE INDEX IF NOT EXISTS idx_industry_bookings_customer
      ON industry_bookings(customer_id);
    CREATE INDEX IF NOT EXISTS idx_industry_bookings_status
      ON industry_bookings(status);
    CREATE INDEX IF NOT EXISTS idx_industry_bookings_resource
      ON industry_bookings(resource_id);
    CREATE INDEX IF NOT EXISTS idx_industry_resources_industry_type
      ON industry_resources(industry_key, resource_type);
  `;
  try {
    db.exec(SCHEMA);
  } catch (e) {
    console.error('[IndustryBooking] Schema migration error:', e.message);
  }
}

// ──────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────
function uid(prefix) {
  return (prefix || 'indb') + '-' + uuidv4().slice(0, 8);
}

function json(res, data, statusCode = 200) {
  if (typeof res.status === 'function') res.status(statusCode).json(data);
  else res.json(data);
}

function errorJson(res, message, statusCode = 400) {
  if (typeof res.status === 'function') res.status(statusCode).json({ error: message });
  else res.json({ error: message });
}

function logAudit(req, action, details) {
  try {
    if (typeof audit === 'function') audit(req, action, 'industry_booking', null, details || {});
  } catch (_) {}
}

function requireAuth(req, res, next) {
  if (typeof auth === 'function') return auth(req, res, next);
  req.user = { id: 'system', role: 'admin' };
  next();
}

function registerRoute(method, urlPattern, middleware, handler) {
  try {
    if (typeof app[method] === 'function') {
      app[method](urlPattern, middleware, handler);
    }
  } catch (e) {
    console.error('[IndustryBooking] Route registration failed for', method, urlPattern, e.message);
  }
}

function getIndustryKey(req) {
  return (req.params && req.params.key) || '';
}

function validIndustryKey(key) {
  if (!key || typeof key !== 'string') return false;
  return /^[a-z][a-z0-9_]*$/.test(key);
}

/**
 * Default booking-type catalogue keyed by industry.
 * Admin can override / extend via the CRUD endpoints.
 */
function getIndustryBookingTypes(industryKey) {
  const types = {
    healthcare_pharma: [
      { type: 'consultation', display_name: 'Doctor Consultation', duration_minutes: 30, requires_staff: 1, max_advance_days: 30, price: 500, custom_fields: '["symptoms","preferred_doctor"]' },
      { type: 'followup', display_name: 'Follow-up Visit', duration_minutes: 15, requires_staff: 1, max_advance_days: 14, price: 300, custom_fields: '[]' },
      { type: 'vaccination', display_name: 'Vaccination', duration_minutes: 20, requires_staff: 1, max_advance_days: 60, price: 200, custom_fields: '["vaccine_name","dose_number"]' },
      { type: 'lab_test', display_name: 'Lab Test', duration_minutes: 15, requires_staff: 1, max_advance_days: 7, price: 0, custom_fields: '["test_name","fasting_required"]' },
      { type: 'telemedicine', display_name: 'Telemedicine Call', duration_minutes: 20, requires_staff: 1, max_advance_days: 14, price: 400, custom_fields: '["platform","link_sent"]' },
      { type: 'mtm_session', display_name: 'MTM Session', duration_minutes: 60, requires_staff: 1, max_advance_days: 30, price: 800, custom_fields: '["medication_list"]' }
    ],
    real_estate: [
      { type: 'site_visit', display_name: 'Site Visit', duration_minutes: 60, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '["project_name"]' },
      { type: 'show_home', display_name: 'Show Home Tour', duration_minutes: 90, requires_staff: 1, max_advance_days: 7, price: 0, custom_fields: '["property_id"]' },
      { type: 'broker_meeting', display_name: 'Meeting with Broker', duration_minutes: 45, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '[]' },
      { type: 'agreement_signing', display_name: 'Agreement Signing', duration_minutes: 60, requires_staff: 1, max_advance_days: 30, price: 0, custom_fields: '["document_ids"]' }
    ],
    education_edtech: [
      { type: 'demo_class', display_name: 'Free Demo Class', duration_minutes: 60, requires_staff: 1, max_advance_days: 7, price: 0, custom_fields: '["course_name","batch"]' },
      { type: 'counseling', display_name: 'Career Counseling', duration_minutes: 30, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '["stream","grade"]' },
      { type: 'parent_meeting', display_name: 'Parent-Teacher Meeting', duration_minutes: 30, requires_staff: 1, max_advance_days: 7, price: 0, custom_fields: '["student_id"]' },
      { type: 'placement_interview', display_name: 'Placement Interview', duration_minutes: 60, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '["company_name","role"]' }
    ],
    automotive: [
      { type: 'test_drive', display_name: 'Test Drive', duration_minutes: 45, requires_staff: 1, max_advance_days: 7, price: 0, custom_fields: '["vehicle_model","location"]' },
      { type: 'service_appointment', display_name: 'Service Appointment', duration_minutes: 120, requires_staff: 1, max_advance_days: 30, price: 0, custom_fields: '["vehicle_no","service_type"]' },
      { type: 'insurance_renewal', display_name: 'Insurance Renewal', duration_minutes: 30, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '["insurer","policy_no"]' },
      { type: 'delivery_pickup', display_name: 'Vehicle Delivery/Pickup', duration_minutes: 60, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '[]' },
      { type: 'home_test_drive', display_name: 'Home Test Drive', duration_minutes: 45, requires_staff: 1, max_advance_days: 7, price: 0, custom_fields: '["address","vehicle_model"]' }
    ],
    hospitality_hotels: [
      { type: 'room_reservation', display_name: 'Room Reservation', duration_minutes: 1440, requires_staff: 0, max_advance_days: 90, price: 5000, custom_fields: '["room_type","nights","checkin"]' },
      { type: 'spa_appointment', display_name: 'Spa Appointment', duration_minutes: 60, requires_staff: 1, max_advance_days: 30, price: 2000, custom_fields: '["treatment","therapist_pref"]' },
      { type: 'restaurant_booking', display_name: 'Restaurant Table', duration_minutes: 120, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '["guests","seating_pref"]' },
      { type: 'banquet_booking', display_name: 'Banquet Hall', duration_minutes: 480, requires_staff: 1, max_advance_days: 90, price: 50000, custom_fields: '["event_type","headcount"]' },
      { type: 'event_venue', display_name: 'Event Venue', duration_minutes: 480, requires_staff: 1, max_advance_days: 90, price: 100000, custom_fields: '["event_type","date_range"]' }
    ],
    beauty_wellness: [
      { type: 'salon_appointment', display_name: 'Salon Service', duration_minutes: 60, requires_staff: 1, max_advance_days: 14, price: 800, custom_fields: '["service","stylist_pref"]' },
      { type: 'spa_session', display_name: 'Spa Session', duration_minutes: 90, requires_staff: 1, max_advance_days: 30, price: 1500, custom_fields: '["treatment","therapist_pref"]' },
      { type: 'fitness_class', display_name: 'Fitness Class', duration_minutes: 60, requires_staff: 1, max_advance_days: 7, price: 500, custom_fields: '["class_type","trainer_pref"]' },
      { type: 'consultation', display_name: 'Wellness Consultation', duration_minutes: 30, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '[]' }
    ],
    legal_services: [
      { type: 'consultation', display_name: 'Legal Consultation', duration_minutes: 60, requires_staff: 1, max_advance_days: 14, price: 2000, custom_fields: '["case_type","urgency"]' },
      { type: 'case_review', display_name: 'Case Review', duration_minutes: 90, requires_staff: 1, max_advance_days: 14, price: 5000, custom_fields: '["case_no","documents"]' },
      { type: 'document_drafting', display_name: 'Document Drafting', duration_minutes: 60, requires_staff: 1, max_advance_days: 7, price: 3000, custom_fields: '["doc_type","complexity"]' },
      { type: 'court_appearance', display_name: 'Court Appearance', duration_minutes: 180, requires_staff: 1, max_advance_days: 30, price: 10000, custom_fields: '["court_name","case_no"]' }
    ],
    government_digital: [
      { type: 'passport_slot', display_name: 'Passport Appointment', duration_minutes: 30, requires_staff: 1, max_advance_days: 60, price: 0, custom_fields: '["passport_type","application_no"]' },
      { type: 'aadhaar_update', display_name: 'Aadhaar Update', duration_minutes: 30, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '["aadhaar_no","update_type"]' },
      { type: 'driving_license', display_name: 'Driving License Slot', duration_minutes: 30, requires_staff: 1, max_advance_days: 30, price: 0, custom_fields: '["license_type","rto_office"]' },
      { type: 'grievance_meeting', display_name: 'Grievance Meeting', duration_minutes: 30, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '["dept","grievance_id"]' }
    ],
    banking_fintech: [
      { type: 'account_opening', display_name: 'Account Opening', duration_minutes: 45, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '["account_type","documents"]' },
      { type: 'loan_consultation', display_name: 'Loan Consultation', duration_minutes: 30, requires_staff: 1, max_advance_days: 14, price: 0, custom_fields: '["loan_type","amount_range"]' },
      { type: 'kyc_update', display_name: 'KYC Update', duration_minutes: 15, requires_staff: 1, max_advance_days: 7, price: 0, custom_fields: '["kyc_type"]' },
      { type: 'investment_advice', display_name: 'Investment Advisory', duration_minutes: 60, requires_staff: 1, max_advance_days: 14, price: 500, custom_fields: '["risk_profile","investment_type"]' }
    ]
  };
  return types[industryKey] || [];
}

/**
 * Seed default booking types for an industry if the table is empty.
 */
function seedBookingTypes(industryKey) {
  if (!validIndustryKey(industryKey)) return;
  try {
    const existing = db.prepare('SELECT COUNT(*) AS cnt FROM industry_booking_types WHERE industry_key=?').get(industryKey);
    if (existing && existing.cnt > 0) return;
    const defaults = getIndustryBookingTypes(industryKey);
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO industry_booking_types
        (id, industry_key, booking_type, display_name, duration_minutes, buffer_minutes, requires_staff, max_advance_days, price, currency, custom_fields, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const tx = db.transaction(() => {
      defaults.forEach(t => {
        stmt.run(uid('ibt'), industryKey, t.type, t.display_name, t.duration_minutes, t.buffer_minutes || 5,
                 t.requires_staff ? 1 : 0, t.max_advance_days || 30, t.price || 0, t.currency || 'INR', t.custom_fields || '[]');
      });
    });
    tx();
  } catch (e) {
    console.error('[IndustryBooking] Seed error for', industryKey, e.message);
  }
}

// ──────────────────────────────────────────────────────────────────────
// init(app) — registers industry booking routes
// ──────────────────────────────────────────────────────────────────────
function init() {

  // ──────────────────────────────────────────────────────────────────
  // Booking types CRUD
  // ──────────────────────────────────────────────────────────────────

  // GET /api/bookings/industries/:key/types — list all booking types
  registerRoute('get', '/api/bookings/industries/:key/types', requireAuth, (req, res) => {
    try {
      const key = getIndustryKey(req);
      if (!validIndustryKey(key)) return errorJson(res, 'Invalid industry_key');

      // Ensure defaults are seeded
      seedBookingTypes(key);

      const rows = db.prepare(
        'SELECT * FROM industry_booking_types WHERE industry_key=? AND active=1 ORDER BY display_name'
      ).all(key);
      json(res, { industry_key: key, count: rows.length, types: rows });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // POST /api/bookings/industries/:key/types — create custom booking type (admin)
  registerRoute('post', '/api/bookings/industries/:key/types', requireAuth, (req, res) => {
    try {
      const key = getIndustryKey(req);
      if (!validIndustryKey(key)) return errorJson(res, 'Invalid industry_key');

      const data = req.body || {};
      const required = ['booking_type', 'display_name'];
      const missing = required.filter(f => !data[f]);
      if (missing.length) return errorJson(res, `Missing fields: ${missing.join(', ')}`);

      const id = uid('ibt');
      db.prepare(`
        INSERT INTO industry_booking_types
          (id, industry_key, booking_type, display_name, duration_minutes, buffer_minutes,
           requires_staff, max_advance_days, price, currency, custom_fields, active)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `).run(
        id, key, data.booking_type, data.display_name,
        data.duration_minutes || 30,
        data.buffer_minutes ?? 5,
        data.requires_staff ? 1 : 0,
        data.max_advance_days || 30,
        data.price || 0,
        data.currency || 'INR',
        JSON.stringify(data.custom_fields || [])
      );

      logAudit(req, 'industry_booking_type_create', { id, industry_key: key, type: data.booking_type });
      json(res, { id, ...data }, 201);
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // PUT /api/bookings/types/:id — update booking type
  registerRoute('put', '/api/bookings/types/:id', requireAuth, (req, res) => {
    try {
      const id = req.params.id;
      const row = db.prepare('SELECT * FROM industry_booking_types WHERE id=?').get(id);
      if (!row) return errorJson(res, 'Booking type not found', 404);

      const data = req.body || {};
      const updates = [];
      const params = [];

      const fieldMap = {
        display_name: 'display_name', duration_minutes: 'duration_minutes',
        buffer_minutes: 'buffer_minutes', requires_staff: 'requires_staff',
        max_advance_days: 'max_advance_days', price: 'price',
        currency: 'currency', active: 'active'
      };
      for (const [col, key] of Object.entries(fieldMap)) {
        if (data[key] !== undefined) {
          if (key === 'requires_staff' || key === 'active') {
            updates.push(`${col}=?`);
            params.push(data[key] ? 1 : 0);
          } else {
            updates.push(`${col}=?`);
            params.push(data[key]);
          }
        }
      }
      if (data.custom_fields !== undefined) {
        updates.push('custom_fields=?');
        params.push(JSON.stringify(data.custom_fields));
      }

      if (!updates.length) return errorJson(res, 'No fields to update');

      params.push(id);
      db.prepare(`UPDATE industry_booking_types SET ${updates.join(', ')} WHERE id=?`).run(...params);

      logAudit(req, 'industry_booking_type_update', { id, updates: updates.length });
      json(res, { id, message: 'Updated' });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // DELETE /api/bookings/types/:id — soft-delete booking type
  registerRoute('delete', '/api/bookings/types/:id', requireAuth, (req, res) => {
    try {
      const id = req.params.id;
      const row = db.prepare('SELECT * FROM industry_booking_types WHERE id=?').get(id);
      if (!row) return errorJson(res, 'Booking type not found', 404);

      db.prepare('UPDATE industry_booking_types SET active=0 WHERE id=?').run(id);
      logAudit(req, 'industry_booking_type_delete', { id });
      json(res, { id, message: 'Deactivated' });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // ──────────────────────────────────────────────────────────────────
  // Industry bookings CRUD + availability
  // ──────────────────────────────────────────────────────────────────

  // POST /api/bookings/industries/:key/book — create a new booking
  registerRoute('post', '/api/bookings/industries/:key/book', requireAuth, (req, res) => {
    try {
      const key = getIndustryKey(req);
      if (!validIndustryKey(key)) return errorJson(res, 'Invalid industry_key');

      const data = req.body || {};
      const required = ['booking_type', 'booking_date', 'booking_time'];
      const missing = required.filter(f => !data[f]);
      if (missing.length) return errorJson(res, `Missing fields: ${missing.join(', ')}`);

      // Validate booking type exists for this industry
      const btype = db.prepare(
        'SELECT * FROM industry_booking_types WHERE industry_key=? AND booking_type=? AND active=1'
      ).get(key, data.booking_type);
      if (!btype) return errorJson(res, `Booking type "${data.booking_type}" not found for ${key}`);

      // Validate customer exists if provided
      let customerName = data.customer_name || '';
      let customerPhone = data.customer_phone || '';
      let customerEmail = data.customer_email || '';
      let customerId = data.customer_id || '';

      if (data.customer_id) {
        try {
          const cust = db.prepare('SELECT * FROM customers WHERE id=? LIMIT 1').get(data.customer_id);
          if (cust) {
            customerName = customerName || cust.name || '';
            customerPhone = customerPhone || cust.phone || '';
            customerEmail = customerEmail || cust.email || '';
          }
        } catch (_) {}
      }

      // Validate staff if provided
      if (data.staff_id) {
        try {
          const staff = db.prepare('SELECT * FROM staff_members WHERE id=? LIMIT 1').get(data.staff_id);
          if (!staff) return errorJson(res, 'Staff member not found', 404);
        } catch (_) {}
      }

      // Validate resource if provided
      if (data.resource_id) {
        try {
          const resource = db.prepare('SELECT * FROM industry_resources WHERE id=? AND active=1').get(data.resource_id);
          if (!resource) return errorJson(res, 'Resource not found or inactive', 404);
        } catch (_) {}
      }

      const id = uid('indb');
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO industry_bookings
          (id, industry_key, booking_type, customer_id, customer_name, customer_phone, customer_email,
           staff_id, resource_id, booking_date, booking_time, duration_minutes, status, notes,
           industry_metadata, price, payment_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?, 'pending')
      `).run(
        id, key, data.booking_type, customerId || null, customerName, customerPhone, customerEmail,
        data.staff_id || null, data.resource_id || null, data.booking_date, data.booking_time,
        btype.duration_minutes || 30, data.notes || '',
        JSON.stringify(data.metadata || {}), data.price || btype.price || 0
      );

      // Notify customer via WhatsApp if phone available
      if (customerPhone) {
        try {
          sendWA(customerPhone,
            `Your ${btype.display_name} is confirmed for ${data.booking_date} at ${data.booking_time}. Ref: ${id}`);
        } catch (_) {}
      }

      // Broadcast event for live dashboards
      try {
        if (typeof broadcast === 'function') {
          broadcast({ type: 'industry_booking_new', data: { id, industry_key: key, type: data.booking_type, date: data.booking_date } }, key);
        }
      } catch (_) {}

      logAudit(req, 'industry_booking_create', { id, industry_key: key, type: data.booking_type });
      json(res, { id, industry_key: key, booking_type: data.booking_type, status: 'confirmed', ref: id }, 201);
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // GET /api/bookings/industries/:key/bookings — list bookings with filters
  registerRoute('get', '/api/bookings/industries/:key/bookings', requireAuth, (req, res) => {
    try {
      const key = getIndustryKey(req);
      if (!validIndustryKey(key)) return errorJson(res, 'Invalid industry_key');

      let query = 'SELECT * FROM industry_bookings WHERE industry_key=?';
      const params = [key];

      if (req.query.status) {
        query += ' AND status=?';
        params.push(req.query.status);
      }
      if (req.query.booking_type) {
        query += ' AND booking_type=?';
        params.push(req.query.booking_type);
      }
      if (req.query.date) {
        query += ' AND booking_date=?';
        params.push(req.query.date);
      }
      if (req.query.date_from) {
        query += ' AND booking_date>=?';
        params.push(req.query.date_from);
      }
      if (req.query.date_to) {
        query += ' AND booking_date<=?';
        params.push(req.query.date_to);
      }
      if (req.query.customer_id) {
        query += ' AND customer_id=?';
        params.push(req.query.customer_id);
      }

      query += ' ORDER BY booking_date DESC, booking_time DESC';

      const limit = parseInt(req.query.limit) || 100;
      const offset = parseInt(req.query.offset) || 0;
      query += ' LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const rows = db.prepare(query).all(...params);
      json(res, { industry_key: key, count: rows.length, bookings: rows });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // PUT /api/bookings/industries/:key/bookings/:id — update booking
  registerRoute('put', '/api/bookings/industries/:key/bookings/:id', requireAuth, (req, res) => {
    try {
      const key = getIndustryKey(req);
      if (!validIndustryKey(key)) return errorJson(res, 'Invalid industry_key');

      const id = req.params.id;
      const row = db.prepare('SELECT * FROM industry_bookings WHERE id=? AND industry_key=?').get(id, key);
      if (!row) return errorJson(res, 'Booking not found', 404);

      const data = req.body || {};
      const allowed = ['status', 'booking_date', 'booking_time', 'staff_id', 'resource_id',
                       'notes', 'price', 'payment_status', 'reminder_sent', 'followup_required', 'followup_date'];
      const updates = [];
      const params = [];

      allowed.forEach(field => {
        if (data[field] !== undefined) {
          if (field === 'reminder_sent' || field === 'followup_required') {
            updates.push(`${field}=?`);
            params.push(data[field] ? 1 : 0);
          } else if (field === 'price') {
            updates.push(`price=?`);
            params.push(data.price);
          } else if (field === 'followup_date') {
            updates.push('followup_date=?');
            params.push(data.followup_date || null);
          } else {
            updates.push(`${field}=?`);
            params.push(data[field] || null);
          }
        }
      });

      if (!updates.length) return errorJson(res, 'No fields to update');

      if (data.metadata !== undefined) {
        updates.push('industry_metadata=?');
        params.push(JSON.stringify(data.metadata));
      }

      params.push(id);
      db.prepare(`UPDATE industry_bookings SET ${updates.join(', ')} WHERE id=?`).run(...params);

      logAudit(req, 'industry_booking_update', { id, updates: updates.length });
      json(res, { id, message: 'Booking updated' });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // DELETE /api/bookings/industries/:key/bookings/:id — cancel booking
  registerRoute('delete', '/api/bookings/industries/:key/bookings/:id', requireAuth, (req, res) => {
    try {
      const key = getIndustryKey(req);
      if (!validIndustryKey(key)) return errorJson(res, 'Invalid industry_key');

      const id = req.params.id;
      const row = db.prepare('SELECT * FROM industry_bookings WHERE id=? AND industry_key=?').get(id, key);
      if (!row) return errorJson(res, 'Booking not found', 404);

      db.prepare("UPDATE industry_bookings SET status='cancelled' WHERE id=?").run(id);

      // Notify customer
      if (row.customer_phone) {
        try {
          sendWA(row.customer_phone,
            `Your ${row.booking_type} on ${row.booking_date} at ${row.booking_time} has been cancelled. Ref: ${id}`);
        } catch (_) {}
      }

      logAudit(req, 'industry_booking_cancel', { id, industry_key: key });
      json(res, { id, message: 'Booking cancelled' });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // GET /api/bookings/industries/:key/availability — check slot availability
  registerRoute('get', '/api/bookings/industries/:key/availability', requireAuth, (req, res) => {
    try {
      const key = getIndustryKey(req);
      if (!validIndustryKey(key)) return errorJson(res, 'Invalid industry_key');

      const date = req.query.date;
      if (!date) return errorJson(res, 'date query parameter is required (YYYY-MM-DD)');

      const resourceId = req.query.resource_id || null;
      const staffId = req.query.staff_id || null;
      const durationMinutes = parseInt(req.query.duration_minutes) || 30;

      // Get booked slots for the day
      let conflictQuery = `
        SELECT booking_time, duration_minutes, resource_id, staff_id, status
        FROM industry_bookings
        WHERE industry_key=? AND booking_date=? AND status NOT IN ('cancelled', 'no_show')
      `;
      const params = [key, date];

      // Filter by resource or staff if provided
      let whereExtra = '';
      if (resourceId) { whereExtra += ` AND resource_id=?`; params.push(resourceId); }
      if (staffId) { whereExtra += ` AND staff_id=?`; params.push(staffId); }

      const bookings = db.prepare(conflictQuery + whereExtra).all(...params);

      // Simple slot calculation: every 15 minutes from 09:00 to 18:00
      const slots = [];
      const startHour = 9, endHour = 18;
      for (let h = startHour; h < endHour; h++) {
        for (let m = 0; m < 60; m += 15) {
          const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
          // Check for conflicts
          let available = true;
          for (const b of bookings) {
            const [bh, bm] = (b.booking_time || '').split(':').map(Number);
            const [eh, em] = [(bh + Math.floor(((bm + durationMinutes) / 60))),
                              ((bm + durationMinutes) % 60)];
            const slotMin = h * 60 + m;
            const bookStart = bh * 60 + bm;
            const bookEnd = bookStart + (b.duration_minutes || 30);

            if (slotMin >= bookStart && slotMin < bookEnd) {
              available = false;
              break;
            }
          }
          slots.push({ time: timeStr, available, duration: durationMinutes });
        }
      }

      // Count available
      const availableSlots = slots.filter(s => s.available);

      json(res, {
        industry_key: key, date, duration_minutes: durationMinutes,
        resource_id: resourceId, staff_id: staffId,
        total_slots: slots.length, available_count: availableSlots.length,
        available_slots: availableSlots.map(s => s.time)
      });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // ──────────────────────────────────────────────────────────────────
  // Resources CRUD
  // ──────────────────────────────────────────────────────────────────

  // POST /api/bookings/industries/:key/resources
  registerRoute('post', '/api/bookings/industries/:key/resources', requireAuth, (req, res) => {
    try {
      const key = getIndustryKey(req);
      if (!validIndustryKey(key)) return errorJson(res, 'Invalid industry_key');

      const data = req.body || {};
      const required = ['resource_type', 'resource_name'];
      const missing = required.filter(f => !data[f]);
      if (missing.length) return errorJson(res, `Missing fields: ${missing.join(', ')}`);

      const id = uid('indr');
      db.prepare(`
        INSERT INTO industry_resources (id, industry_key, resource_type, resource_name, capacity, hourly_rate, metadata, active)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1)
      `).run(
        id, key, data.resource_type, data.resource_name,
        data.capacity || 1, data.hourly_rate || 0,
        JSON.stringify(data.metadata || {})
      );

      logAudit(req, 'industry_resource_create', { id, industry_key: key, type: data.resource_type });
      json(res, { id, ...data }, 201);
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // GET /api/bookings/industries/:key/resources
  registerRoute('get', '/api/bookings/industries/:key/resources', requireAuth, (req, res) => {
    try {
      const key = getIndustryKey(req);
      if (!validIndustryKey(key)) return errorJson(res, 'Invalid industry_key');

      let query = 'SELECT * FROM industry_resources WHERE industry_key=?';
      const params = [key];

      if (req.query.resource_type) {
        query += ' AND resource_type=?';
        params.push(req.query.resource_type);
      }
      query += ' ORDER BY resource_name ASC';

      const rows = db.prepare(query).all(...params);
      json(res, { industry_key: key, count: rows.length, resources: rows });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // PUT /api/bookings/resources/:id
  registerRoute('put', '/api/bookings/resources/:id', requireAuth, (req, res) => {
    try {
      const id = req.params.id;
      const row = db.prepare('SELECT * FROM industry_resources WHERE id=?').get(id);
      if (!row) return errorJson(res, 'Resource not found', 404);

      const data = req.body || {};
      const updates = [];
      const params = [];

      ['resource_name', 'resource_type', 'capacity', 'hourly_rate', 'active'].forEach(field => {
        if (data[field] !== undefined) {
          updates.push(`${field}=?`);
          params.push(data[field]);
        }
      });
      if (data.metadata !== undefined) {
        updates.push('metadata=?');
        params.push(JSON.stringify(data.metadata));
      }

      if (!updates.length) return errorJson(res, 'No fields to update');

      params.push(id);
      db.prepare(`UPDATE industry_resources SET ${updates.join(', ')} WHERE id=?`).run(...params);

      logAudit(req, 'industry_resource_update', { id });
      json(res, { id, message: 'Resource updated' });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // DELETE /api/bookings/resources/:id
  registerRoute('delete', '/api/bookings/resources/:id', requireAuth, (req, res) => {
    try {
      const id = req.params.id;
      const row = db.prepare('SELECT * FROM industry_resources WHERE id=?').get(id);
      if (!row) return errorJson(res, 'Resource not found', 404);

      db.prepare('DELETE FROM industry_resources WHERE id=?').run(id);

      // Unlink any bookings pointing to this resource
      db.prepare('UPDATE industry_bookings SET resource_id=NULL WHERE resource_id=?').run(id);

      logAudit(req, 'industry_resource_delete', { id });
      json(res, { id, message: 'Resource deleted' });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  console.log('  [IndustryBooking] CRUD routes registered for booking types, bookings, resources, availability');
}

module.exports = { schema, init, getIndustryBookingTypes, seedBookingTypes };
