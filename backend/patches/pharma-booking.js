/**
 * Pharma Booking Module — BookMe Landing Platform
 *
 * Adds pharmacy-specific booking endpoints for consultations, MTM sessions,
 * and vaccination appointments. Sits on top of the existing bookings table.
 *
 * Vars in scope: app, db, uuidv4, auth, audit, sendEmail, sendWhatsApp, broadcast
 *
 * Usage:
 *   const pharmaBooking = require('./backend/patches/pharma-booking');
 *   pharmaBooking.schema();
 *   pharmaBooking.init(app);
 */

// ──────────────────────────────────────────────────────────────────────
// schema() — pharma_bookings table for consultation-specific metadata
// ──────────────────────────────────────────────────────────────────────
function schema() {
  const SCHEMA = `
    CREATE TABLE IF NOT EXISTS pharma_bookings (
      id                TEXT PRIMARY KEY,
      booking_id        TEXT NOT NULL,
      page_id           TEXT NOT NULL,
      customer_id       TEXT,
      consultation_type TEXT NOT NULL
                        CHECK(consultation_type IN ('prescription_review','medication_review','vaccination','mtm')),
      pharmacist_id     TEXT,
      vaccine_name      TEXT,
      dose_number       INTEGER,
      prescription_id   TEXT,
      notes             TEXT,
      follow_up_required INTEGER DEFAULT 0,
      follow_up_date    TEXT,
      mtm_session_id    TEXT,
      reminders_sent    INTEGER DEFAULT 0,
      status            TEXT DEFAULT 'scheduled'
                        CHECK(status IN ('scheduled','completed','cancelled','no_show')),
      created_at        TEXT DEFAULT (datetime('now')),
      updated_at        TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_pharma_bookings_page_date
      ON pharma_bookings(page_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_pharma_bookings_type
      ON pharma_bookings(consultation_type);
    CREATE INDEX IF NOT EXISTS idx_pharma_bookings_pharmacist
      ON pharma_bookings(pharmacist_id);
    CREATE INDEX IF NOT EXISTS idx_pharma_bookings_status
      ON pharma_bookings(status);
  `;
  try {
    db.exec(SCHEMA);
  } catch (e) {
    console.error('[PharmaBooking] Schema migration error:', e.message);
  }
}

// ──────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────
function uid(prefix) {
  return (prefix || 'phrma') + '-' + uuidv4().slice(0, 8);
}

function getPageId(req) {
  try {
    if (req && req.params && req.params.pageId) return req.params.pageId;
    if (req && req.body && req.body.page_id) return req.body.page_id;
    if (app && app.locals && app.locals.pageId) return app.locals.pageId;
  } catch (_) {}
  return 'default';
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
    if (typeof audit === 'function') audit(req, action, 'pharma_booking', null, details || {});
  } catch (_) {}
}

function sendWA(to, message) {
  try { if (typeof sendWhatsApp === 'function') sendWhatsApp(to, message); } catch (_) {}
}

function requireAuth(req, res, next) {
  if (typeof auth === 'function') return auth(req, res, next);
  req.user = { id: 'system', role: 'admin' };
  next();
}

function registerRoute(method, urlPattern, handler) {
  try {
    if (typeof app[method] === 'function') {
      app[method](urlPattern, handler);
    }
  } catch (e) {
    console.error('[PharmaBooking] Route registration failed for', method, urlPattern, e.message);
  }
}

// ──────────────────────────────────────────────────────────────────────
// init(app) — registers pharma booking routes
// ──────────────────────────────────────────────────────────────────────
function init() {
  // ──────────────────────────────────────────────────────────────────
  // POST /api/bookings/pharma/consultation
  //   Body: customer_id, consultation_type, pharmacist_id,
  //         preferred_date, preferred_time_slot, notes, prescription_id
  // ──────────────────────────────────────────────────────────────────
  registerRoute('post', '/api/bookings/pharma/consultation', requireAuth, (req, res) => {
    try {
      const data = req.body || {};
      const validTypes = ['prescription_review', 'medication_review', 'vaccination', 'mtm'];
      if (!validTypes.includes(data.consultation_type))
        return errorJson(res, `consultation_type must be one of: ${validTypes.join(', ')}`);
      if (!data.customer_id) return errorJson(res, 'customer_id is required');
      if (!data.preferred_date) return errorJson(res, 'preferred_date is required');
      if (!data.preferred_time_slot) return errorJson(res, 'preferred_time_slot is required');

      const pid = data.page_id || getPageId(req);
      const customer = db.prepare('SELECT * FROM customers WHERE id=? LIMIT 1').get(data.customer_id);
      if (!customer) return errorJson(res, 'Customer not found', 404);

      if (data.pharmacist_id) {
        const pharm = db.prepare('SELECT * FROM staff_members WHERE id=? LIMIT 1').get(data.pharmacist_id);
        if (!pharm) return errorJson(res, 'Pharmacist not found', 404);
      }

      let serviceRow = db.prepare(
        `SELECT * FROM services WHERE page_id=? AND (category='pharma' OR name LIKE '%pharma%' OR name LIKE '%consult%') LIMIT 1`
      ).get(pid);
      if (!serviceRow) {
        serviceRow = db.prepare('SELECT * FROM services WHERE page_id=? AND active=1 LIMIT 1').get(pid);
      }

      const bookingId = uuidv4();
      const pharmaId = uid('phrma');
      const notesCombined = [
        data.notes || '',
        data.prescription_id ? `Prescription: ${data.prescription_id}` : '',
        `Consultation type: ${data.consultation_type}`
      ].filter(Boolean).join('\n');

      db.prepare(`
        INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone,
          date, time_slot, duration_min, notes, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')
      `).run(
        bookingId, pid,
        serviceRow?.id || null,
        customer.name || 'Pharma Customer',
        customer.email || '',
        customer.phone || '',
        data.preferred_date,
        data.preferred_time_slot,
        data.duration_min || 30,
        notesCombined
      );

      db.prepare(`
        INSERT INTO pharma_bookings (id, booking_id, page_id, customer_id, consultation_type,
          pharmacist_id, prescription_id, notes, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled')
      `).run(
        pharmaId, bookingId, pid, data.customer_id, data.consultation_type,
        data.pharmacist_id || null, data.prescription_id || null, data.notes || ''
      );

      // WhatsApp confirmation
      if (customer.phone) {
        sendWA(customer.phone,
          `Your ${data.consultation_type.replace('_', ' ')} consultation is booked for ${data.preferred_date} at ${data.preferred_time_slot}. Ref: ${pharmaId}`);
      }

      // Notify pharmacist
      if (data.pharmacist_id) {
        try {
          const pharm = db.prepare('SELECT * FROM staff_members WHERE id=?').get(data.pharmacist_id);
          if (pharm?.phone) {
            sendWA(pharm.phone,
              `New pharma consultation: ${customer.name} on ${data.preferred_date} at ${data.preferred_time_slot} (${data.consultation_type})`);
          }
        } catch (_) {}
      }

      // Calendar event broadcast (admin panel listens)
      try {
        if (typeof broadcast === 'function') {
          broadcast({ type: 'pharma_booking_new', data: { id: pharmaId, booking_id: bookingId, type: data.consultation_type } }, pid);
        }
      } catch (_) {}

      logAudit(req, 'pharma_consultation_create', { id: pharmaId, type: data.consultation_type, customer_id: data.customer_id });

      json(res, { id: pharmaId, booking_id: bookingId, status: 'scheduled' }, 201);
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // ──────────────────────────────────────────────────────────────────
  // GET /api/bookings/pharma/today — today's pharmacy consultations
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/bookings/pharma/today', requireAuth, (req, res) => {
    try {
      const pid = getPageId(req);
      const today = new Date().toISOString().slice(0, 10);

      const rows = db.prepare(`
        SELECT pb.*, b.visitor_name, b.visitor_email, b.visitor_phone, b.time_slot, b.duration_min,
               sm.name AS pharmacist_name,
               c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
        FROM pharma_bookings pb
        JOIN bookings b ON pb.booking_id = b.id
        LEFT JOIN staff_members sm ON pb.pharmacist_id = sm.id
        LEFT JOIN customers c ON pb.customer_id = c.id
        WHERE pb.page_id = ? AND b.date = ?
        ORDER BY b.time_slot ASC
      `).all(pid, today);

      json(res, { date: today, count: rows.length, consultations: rows });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // ──────────────────────────────────────────────────────────────────
  // POST /api/bookings/pharma/:id/complete
  //   Body: notes, follow_up_required (bool), follow_up_date (optional)
  // ──────────────────────────────────────────────────────────────────
  registerRoute('post', '/api/bookings/pharma/:id/complete', requireAuth, (req, res) => {
    try {
      const data = req.body || {};
      const pid = getPageId(req);
      const row = db.prepare('SELECT * FROM pharma_bookings WHERE id=? AND page_id=?').get(req.params.id, pid);
      if (!row) return errorJson(res, 'Pharma booking not found', 404);

      let mtmSessionId = row.mtm_session_id;
      if (row.consultation_type === 'mtm') {
        mtmSessionId = row.mtm_session_id || uid('mtm');
        try {
          db.prepare(`
            INSERT OR IGNORE INTO mtm_sessions (id, page_id, customer_id, pharmacist_id, booking_id, status, created_at)
            VALUES (?, ?, ?, ?, ?, 'in_progress', ?)
          `).run(mtmSessionId, pid, row.customer_id, row.pharmacist_id, row.booking_id, new Date().toISOString());
        } catch (e) {
          // mtm_sessions may not exist on every page; non-fatal
        }
      }

      db.prepare(`
        UPDATE pharma_bookings
        SET notes = COALESCE(?, notes),
            follow_up_required = ?,
            follow_up_date = ?,
            mtm_session_id = ?,
            status = 'completed',
            updated_at = datetime('now')
        WHERE id = ?
      `).run(
        data.notes ?? null,
        data.follow_up_required ? 1 : 0,
        data.follow_up_date || null,
        mtmSessionId,
        req.params.id
      );

      try {
        db.prepare(`UPDATE bookings SET status='completed' WHERE id=?`).run(row.booking_id);
      } catch (_) {}

      logAudit(req, 'pharma_consultation_complete', {
        id: req.params.id,
        follow_up: !!data.follow_up_required,
        mtm: row.consultation_type === 'mtm'
      });

      json(res, {
        id: req.params.id,
        status: 'completed',
        follow_up_required: !!data.follow_up_required,
        mtm_session_id: mtmSessionId
      });
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  // ──────────────────────────────────────────────────────────────────
  // POST /api/bookings/pharma/vaccination-slot
  //   Body: customer_id, vaccine_name, dose_number, preferred_date, preferred_time
  // ──────────────────────────────────────────────────────────────────
  registerRoute('post', '/api/bookings/pharma/vaccination-slot', requireAuth, (req, res) => {
    try {
      const data = req.body || {};
      if (!data.customer_id) return errorJson(res, 'customer_id is required');
      if (!data.vaccine_name) return errorJson(res, 'vaccine_name is required');
      if (!data.preferred_date) return errorJson(res, 'preferred_date is required');
      if (!data.preferred_time) return errorJson(res, 'preferred_time is required');

      const pid = data.page_id || getPageId(req);
      const customer = db.prepare('SELECT * FROM customers WHERE id=? LIMIT 1').get(data.customer_id);
      if (!customer) return errorJson(res, 'Customer not found', 404);

      const bookingId = uuidv4();
      const pharmaId = uid('vac');

      let serviceRow = db.prepare(
        `SELECT * FROM services WHERE page_id=? AND (name LIKE '%vaccin%' OR category='vaccination') LIMIT 1`
      ).get(pid);
      if (!serviceRow) {
        serviceRow = db.prepare('SELECT * FROM services WHERE page_id=? AND active=1 LIMIT 1').get(pid);
      }

      const notesCombined = [
        `Vaccination: ${data.vaccine_name}`,
        `Dose: ${data.dose_number || 1}`,
        data.notes || ''
      ].filter(Boolean).join('\n');

      db.prepare(`
        INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone,
          date, time_slot, duration_min, notes, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')
      `).run(
        bookingId, pid,
        serviceRow?.id || null,
        customer.name || 'Vaccination Customer',
        customer.email || '',
        customer.phone || '',
        data.preferred_date,
        data.preferred_time,
        15,
        notesCombined
      );

      db.prepare(`
        INSERT INTO pharma_bookings (id, booking_id, page_id, customer_id, consultation_type,
          pharmacist_id, vaccine_name, dose_number, notes, status)
        VALUES (?, ?, ?, ?, 'vaccination', ?, ?, ?, ?, 'scheduled')
      `).run(
        pharmaId, bookingId, pid, data.customer_id,
        data.pharmacist_id || null,
        data.vaccine_name,
        data.dose_number || 1,
        data.notes || ''
      );

      // Try to link to vaccination_records if the table exists
      try {
        db.prepare(`
          INSERT INTO vaccination_records (id, page_id, customer_id, vaccine_name, dose_number,
            scheduled_date, status, created_at)
          VALUES (?, ?, ?, ?, ?, ?, 'scheduled', ?)
        `).run(uid('vac'), pid, data.customer_id, data.vaccine_name, data.dose_number || 1,
                data.preferred_date, new Date().toISOString());
      } catch (e) {
        // table may not exist on every page — non-fatal
      }

      // Send confirmation + reminder schedule
      if (customer.phone) {
        sendWA(customer.phone,
          `Your ${data.vaccine_name} (dose ${data.dose_number || 1}) is booked for ${data.preferred_date} at ${data.preferred_time}. Ref: ${pharmaId}`);
      }

      // 24h reminder schedule
      try {
        const reminderAt = new Date(`${data.preferred_date}T${data.preferred_time}:00`);
        reminderAt.setHours(reminderAt.getHours() - 24);
        db.prepare(`
          INSERT INTO booking_reminders (id, booking_id, page_id, type, timing, scheduled_at, status, payload)
          VALUES (?, ?, ?, 'whatsapp', '24h_before', ?, 'pending', ?)
        `).run(
          uuidv4(), bookingId, pid,
          reminderAt.toISOString(),
          JSON.stringify({
            customer_name: customer.name, customer_phone: customer.phone,
            vaccine: data.vaccine_name, dose: data.dose_number || 1,
            date: data.preferred_date, time: data.preferred_time
          })
        );
      } catch (e) {
        // booking_reminders may not exist on every page — non-fatal
      }

      logAudit(req, 'pharma_vaccination_book', {
        id: pharmaId, vaccine: data.vaccine_name, dose: data.dose_number || 1
      });

      json(res, {
        id: pharmaId,
        booking_id: bookingId,
        vaccine: data.vaccine_name,
        dose: data.dose_number || 1,
        date: data.preferred_date,
        time: data.preferred_time,
        status: 'scheduled'
      }, 201);
    } catch (e) {
      errorJson(res, e.message, 500);
    }
  });

  console.log('  [PharmaBooking] Consultation, today, complete, and vaccination routes registered');
}

module.exports = { schema, init };
