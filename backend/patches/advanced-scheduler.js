// ============================================================
//  ADVANCED SCHEDULING ENGINE PATCH
//  Appends to: server.js
//  Dependencies: better-sqlite3, express, uuidv4
//  Provides: 12 tables, 40+ routes, helpers, event handlers
// ============================================================

// ── Additional Schema ────────────────────────────────────────

const SCHEDULER_SCHEMA = `
-- 1. Appointment Types (service categories with rich settings)
CREATE TABLE IF NOT EXISTS appointment_types (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT NOT NULL,
  name                TEXT NOT NULL,
  description         TEXT,
  color               TEXT DEFAULT '#3b82f6',
  duration_min        INTEGER DEFAULT 30,
  buffer_min_before   INTEGER DEFAULT 0,
  buffer_min_after    INTEGER DEFAULT 0,
  max_participants    INTEGER DEFAULT 1,
  location_type       TEXT DEFAULT 'online' CHECK(location_type IN ('online','phone','in_person','custom')),
  location_details    TEXT DEFAULT '{}',
  requires_approval   INTEGER DEFAULT 0,
  allow_reschedule    INTEGER DEFAULT 1,
  allow_cancel        INTEGER DEFAULT 1,
  cancellation_hours_min INTEGER DEFAULT 24,
  reschedule_hours_min  INTEGER DEFAULT 24,
  price               REAL DEFAULT 0,
  currency            TEXT DEFAULT 'USD',
  payment_required    INTEGER DEFAULT 0,
  preparation_instructions TEXT,
  follow_up_instructions  TEXT,
  sort_order          INTEGER DEFAULT 0,
  active              INTEGER DEFAULT 1,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 2. Resource Booking (rooms, equipment, vehicles)
CREATE TABLE IF NOT EXISTS resource_booking (
  id              TEXT PRIMARY KEY,
  page_id         TEXT NOT NULL,
  resource_type   TEXT DEFAULT 'room' CHECK(resource_type IN ('room','equipment','vehicle')),
  resource_id     TEXT NOT NULL,
  resource_name   TEXT NOT NULL,
  booked_by       TEXT,
  purpose         TEXT,
  start_time      TEXT NOT NULL,
  end_time        TEXT NOT NULL,
  status          TEXT DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled','completed')),
  notes           TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 3. Appointment Reminders
CREATE TABLE IF NOT EXISTS appointment_reminders (
  id            TEXT PRIMARY KEY,
  booking_id    TEXT,
  channel       TEXT DEFAULT 'email' CHECK(channel IN ('email','sms','whatsapp','push','voice')),
  timing_type   TEXT DEFAULT 'before' CHECK(timing_type IN ('before','after')),
  timing_value  INTEGER DEFAULT 60,
  timing_unit   TEXT DEFAULT 'minutes' CHECK(timing_unit IN ('minutes','hours','days','weeks')),
  template_id   TEXT,
  sent_at       TEXT,
  status        TEXT DEFAULT 'pending' CHECK(status IN ('pending','sent','failed','cancelled')),
  created_at    TEXT DEFAULT (datetime('now'))
);

-- 4. Group Bookings
CREATE TABLE IF NOT EXISTS group_bookings (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT NOT NULL,
  service_id          TEXT,
  host_id             TEXT,
  max_participants    INTEGER DEFAULT 10,
  current_participants INTEGER DEFAULT 0,
  date                TEXT NOT NULL,
  time_slot           TEXT NOT NULL,
  duration_min        INTEGER DEFAULT 60,
  location            TEXT DEFAULT '{}',
  price_per_person    REAL DEFAULT 0,
  currency            TEXT DEFAULT 'USD',
  status              TEXT DEFAULT 'open' CHECK(status IN ('open','full','cancelled','completed')),
  allow_waitlist      INTEGER DEFAULT 1,
  description         TEXT,
  created_at          TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 5. Group Booking Participants
CREATE TABLE IF NOT EXISTS group_booking_participants (
  id              TEXT PRIMARY KEY,
  group_booking_id TEXT NOT NULL,
  booking_id      TEXT,
  customer_id     TEXT,
  name            TEXT NOT NULL,
  email           TEXT,
  phone           TEXT,
  payment_status  TEXT DEFAULT 'pending' CHECK(payment_status IN ('pending','paid','refunded','failed')),
  notes           TEXT,
  joined_at       TEXT DEFAULT (datetime('now'))
);

-- 6. Booking Waiting List
CREATE TABLE IF NOT EXISTS booking_waiting_list (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT NOT NULL,
  service_id          TEXT,
  resource_id         TEXT,
  preferred_date      TEXT,
  preferred_time_slots TEXT DEFAULT '[]',
  customer_name       TEXT NOT NULL,
  customer_email      TEXT,
  customer_phone      TEXT,
  notes               TEXT,
  status              TEXT DEFAULT 'waiting' CHECK(status IN ('waiting','notified','booked','expired','cancelled')),
  notified_at         TEXT,
  responded_at        TEXT,
  expires_at          TEXT,
  created_at          TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 7. Smart Schedule Optimizer
CREATE TABLE IF NOT EXISTS smart_schedule_optimizer (
  id                TEXT PRIMARY KEY,
  page_id           TEXT NOT NULL UNIQUE,
  settings          TEXT DEFAULT '{}',
  last_optimized_at TEXT,
  created_at        TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 8. Booking Packages
CREATE TABLE IF NOT EXISTS booking_packages (
  id                TEXT PRIMARY KEY,
  page_id           TEXT NOT NULL,
  name              TEXT NOT NULL,
  description       TEXT,
  service_ids       TEXT DEFAULT '[]',
  total_price       REAL DEFAULT 0,
  original_price    REAL DEFAULT 0,
  currency          TEXT DEFAULT 'USD',
  validity_days     INTEGER DEFAULT 365,
  max_redemptions   INTEGER DEFAULT 1,
  allow_gifting     INTEGER DEFAULT 0,
  is_active         INTEGER DEFAULT 1,
  sort_order        INTEGER DEFAULT 0,
  created_at        TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 9. Booking Package Redemptions
CREATE TABLE IF NOT EXISTS booking_package_redemptions (
  id          TEXT PRIMARY KEY,
  package_id  TEXT NOT NULL,
  booking_id  TEXT,
  customer_id TEXT,
  redeemed_at TEXT DEFAULT (datetime('now'))
);

-- 10. Time Slot Blocks (maintenance, breaks, etc.)
CREATE TABLE IF NOT EXISTS time_slot_blocks (
  id              TEXT PRIMARY KEY,
  page_id         TEXT NOT NULL,
  block_name      TEXT NOT NULL,
  block_type      TEXT DEFAULT 'unavailable' CHECK(block_type IN ('maintenance','break','meeting','unavailable','holiday','time_off')),
  start_time      TEXT NOT NULL,
  end_time        TEXT NOT NULL,
  recurring_pattern TEXT DEFAULT '{}',
  applies_to      TEXT DEFAULT 'all' CHECK(applies_to IN ('all','services','staff')),
  staff_ids       TEXT DEFAULT '[]',
  service_ids     TEXT DEFAULT '[]',
  color           TEXT DEFAULT '#ef4444',
  notes           TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 11. Smart Suggestions
CREATE TABLE IF NOT EXISTS smart_suggestions (
  id              TEXT PRIMARY KEY,
  page_id         TEXT NOT NULL,
  customer_id     TEXT,
  suggestion_type TEXT DEFAULT 'optimal_time' CHECK(suggestion_type IN ('optimal_time','alternative_service','package_deal','upsell','cross_sell')),
  suggestion_data TEXT DEFAULT '{}',
  confidence_score REAL DEFAULT 0,
  shown_at        TEXT,
  clicked_at      TEXT,
  converted       INTEGER DEFAULT 0,
  dismissed_at    TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 12. Calendar Busy Times
CREATE TABLE IF NOT EXISTS calendar_busy_times (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  source      TEXT DEFAULT 'booking' CHECK(source IN ('booking','task','block','holiday','time_off','sick_leave','vacation')),
  source_id   TEXT,
  start_time  TEXT NOT NULL,
  end_time    TEXT NOT NULL,
  title       TEXT,
  color       TEXT DEFAULT '#ef4444',
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_booking_page_date ON bookings(page_id, date);
CREATE INDEX IF NOT EXISTS idx_appt_types_page ON appointment_types(page_id);
CREATE INDEX IF NOT EXISTS idx_resource_booking_page ON resource_booking(page_id);
CREATE INDEX IF NOT EXISTS idx_group_bookings_page ON group_bookings(page_id);
CREATE INDEX IF NOT EXISTS idx_waitlist_page ON booking_waiting_list(page_id);
CREATE INDEX IF NOT EXISTS idx_busy_times_page ON calendar_busy_times(page_id, start_time, end_time);
`;

db.exec(SCHEDULER_SCHEMA);

// ── Scheduler Helpers ────────────────────────────────────────

/**
 * Convert timing config to a JavaScript Date offset (minutes)
 */
function reminderOffsetMinutes(reminder) {
  const v = reminder.timing_value || 60;
  const u = reminder.timing_unit || 'minutes';
  const map = { minutes: 1, hours: 60, days: 1440, weeks: 10080 };
  return v * (map[u] || 1);
}

/**
 * Format a booking with enriched appointment_type data
 */
function enrichBooking(row) {
  if (!row.service_id) return row;
  const appt = db.prepare('SELECT * FROM appointment_types WHERE id=?').get(row.service_id);
  return { ...row, appointment_type: appt || null };
}

/**
 * Get busy time windows for a page within a date range
 */
function getBusyWindows(pageId, startISO, endISO) {
  const sql = `
    SELECT start_time, end_time, title, source FROM calendar_busy_times
    WHERE page_id = ? AND start_time < ? AND end_time > ?
    UNION ALL
    SELECT time_slot as start_time,
      datetime(strftime('%s', time_slot) + (duration_min * 60), 'unixepoch') as end_time,
      'booking', 'booking'
    FROM bookings WHERE page_id = ? AND date >= ? AND date <= ? AND status IN ('confirmed','pending')
    UNION ALL
    SELECT start_time, end_time, block_name, 'block'
    FROM time_slot_blocks WHERE page_id = ? AND start_time < ? AND end_time > ?
    ORDER BY start_time ASC
  `;
  const rows = db.prepare(sql).all(pageId, endISO, startISO, pageId, startISO, endISO, pageId, endISO, startISO);
  return rows.map(r => ({
    start: r.start_time,
    end: r.end_time,
    title: r.title,
    source: r.source
  }));
}

/**
 * Check if a proposed time range overlaps with existing busy windows
 */
function hasConflict(pageId, startISO, endISO) {
  const busy = getBusyWindows(pageId, startISO, endISO);
  for (const b of busy) {
    if (startISO < b.end && endISO > b.start) return true;
  }
  return false;
}

/**
 * Insert a busy time entry (idempotent helper)
 */
function insertBusyTime(pageId, source, sourceId, startTime, endTime, title, color) {
  const id = uuidv4();
  db.prepare('INSERT OR IGNORE INTO calendar_busy_times (id,page_id,source,source_id,start_time,end_time,title,color) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, pageId, source, sourceId, startTime, endTime, title, color || '#3b82f6');
  return id;
}

function removeBusyTime(pageId, source, sourceId) {
  db.prepare('DELETE FROM calendar_busy_times WHERE page_id=? AND source=? AND source_id=?')
    .run(pageId, source, sourceId);
}

/**
 * Find the next N available slots given constraints
 */
function findAvailableSlots(pageId, dateStr, durationMin, serviceId, maxResults) {
  const max = maxResults || 8;
  const daySlots = db.prepare('SELECT * FROM availability WHERE page_id=?').all(pageId);
  const blocks = db.prepare('SELECT * FROM time_slot_blocks WHERE page_id=?').all(pageId);
  const bookings = db.prepare('SELECT time_slot FROM bookings WHERE page_id=? AND date=? AND status IN ("confirmed","pending")').all(pageId, dateStr);

  const date = new Date(dateStr + 'T00:00:00');
  const dow = date.getDay();

  const dayAvailability = daySlots.filter(s => s.day_of_week === dow);
  if (dayAvailability.length === 0) return [];

  const blockRanges = blocks.map(b => ({ start: b.start_time, end: b.end_time }));
  const results = [];

  for (const slot of dayAvailability) {
    let [sh, sm] = slot.start_time.split(':').map(Number);
    const [eh] = slot.end_time.split(':').map(Number);
    while (results.length < max && sh < eh) {
      const timeStr = `${String(sh).padStart(2,'0')}:${String(sm).padStart(2,'0')}`;
      const isTaken = bookings.some(b => b.time_slot === timeStr);
      if (!isTaken) {
        const endMin = sh * 60 + sm + durationMin;
        const endH = Math.floor(endMin / 60);
        const endM = endMin % 60;
        const endStr = `${String(endH).padStart(2,'0')}:${String(endM).padStart(2,'0')}`;
        let blocked = false;
        for (const br of blockRanges) {
          if (timeStr >= br.start && timeStr < br.end) { blocked = true; break; }
        }
        if (!blocked) results.push({ time: timeStr, end: endStr });
      }
      sm += durationMin;
      if (sm >= 60) { sh += Math.floor(sm / 60); sm %= 60; }
    }
  }
  return results.slice(0, max);
}

/**
 * Generate smart suggestions based on booking patterns
 */
function generateSmartSuggestions(pageId, customerId) {
  const suggestions = [];
  const customerBookings = db.prepare('SELECT * FROM bookings WHERE page_id=? AND visitor_email = (SELECT visitor_email FROM bookings WHERE id=?) ORDER BY date DESC LIMIT 10').all(pageId, customerId);

  // Find most popular time slot
  const timeCounts = {};
  const pastBookings = db.prepare('SELECT time_slot FROM bookings WHERE page_id=? AND status="confirmed"').all(pageId);
  pastBookings.forEach(b => { timeCounts[b.time_slot] = (timeCounts[b.time_slot] || 0) + 1; });
  const topTimes = Object.entries(timeCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t);

  if (topTimes.length > 0) {
    suggestions.push({
      type: 'optimal_time',
      data: { preferred_slots: topTimes, reason: 'Based on your booking patterns' },
      confidence_score: 0.85
    });
  }

  // Package deal suggestions
  const packages = db.prepare('SELECT * FROM booking_packages WHERE page_id=? AND is_active=1').all(pageId);
  if (packages.length > 0) {
    suggestions.push({
      type: 'package_deal',
      data: { packages: packages.slice(0, 3), reason: 'Save more with bundled services' },
      confidence_score: 0.70
    });
  }

  // Upsell based on most booked service
  const serviceCounts = {};
  pastBookings.forEach(b => {
    const svc = db.prepare('SELECT service_id FROM bookings WHERE id=?').get(b.id);
    if (svc) serviceCounts[svc.service_id] = (serviceCounts[svc.service_id] || 0) + 1;
  });
  const topService = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1])[0];
  if (topService) {
    const related = db.prepare('SELECT * FROM appointment_types WHERE page_id=? AND id != ? AND active=1 LIMIT 3').all(pageId, topService[0]);
    if (related.length > 0) {
      suggestions.push({
        type: 'upsell',
        data: { service: topService[0], related_services: related },
        confidence_score: 0.65
      });
    }
  }

  return suggestions;
}

/**
 * Emit a WebSocket event for a page
 */
function wsEmit(pageId, payload) {
  wss.clients.forEach(client => {
    if (client.readyState === 1 && client.pageId === pageId) {
      client.send(JSON.stringify(payload));
    }
  });
}

/**
 * Send a notification via the specified channel
 */
async function sendNotification({ bookingId, customerEmail, customerPhone, channel, subject, htmlBody, textBody, pageId }) {
  switch (channel) {
    case 'email':
      try {
        await sendEmail({ to: customerEmail, subject, html: htmlBody, text: textBody });
      } catch (e) { console.error('[Notification] Email failed:', e.message); }
      break;
    case 'whatsapp':
      try {
        if (customerPhone && pageId) {
          await sendWhatsApp({ phone: customerPhone, pageId, message: textBody || subject });
        }
      } catch (e) { console.error('[Notification] WhatsApp failed:', e.message); }
      break;
    case 'sms':
    case 'push':
    case 'voice':
      console.log(`[Notification] Channel "${channel}" queued for booking ${bookingId}`);
      break;
    default:
      break;
  }
}

// ============================================================
//  ROUTES — Advanced Scheduling Engine
// ============================================================

// ── 1. Appointment Types ────────────────────────────────────

// GET /api/scheduler/appointment-types/:pageId
app.get('/api/scheduler/appointment-types/:pageId', auth, (req, res) => {
  const { active } = req.query;
  let sql = 'SELECT * FROM appointment_types WHERE page_id=?', params = [req.params.pageId];
  if (active !== undefined) { sql += ' AND active=?'; params.push(active === 'true' || active === '1' ? 1 : 0); }
  sql += ' ORDER BY sort_order, name';
  res.json(db.prepare(sql).all(...params));
});

// POST /api/scheduler/appointment-types/:pageId
app.post('/api/scheduler/appointment-types/:pageId', auth, (req, res) => {
  const { name, description, color, duration_min, buffer_min_before, buffer_min_after, max_participants,
          location_type, location_details, requires_approval, allow_reschedule, allow_cancel,
          cancellation_hours_min, reschedule_hours_min, price, currency, payment_required,
          preparation_instructions, follow_up_instructions, sort_order } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const id = uuidv4();
  db.prepare(`INSERT INTO appointment_types (id,page_id,name,description,color,duration_min,buffer_min_before,buffer_min_after,max_participants,location_type,location_details,requires_approval,allow_reschedule,allow_cancel,cancellation_hours_min,reschedule_hours_min,price,currency,payment_required,preparation_instructions,follow_up_instructions,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, req.params.pageId, name, description || '', color || '#3b82f6', duration_min || 30, buffer_min_before || 0, buffer_min_after || 0, max_participants || 1, location_type || 'online', JSON.stringify(location_details || {}), requires_approval ? 1 : 0, allow_reschedule !== false ? 1 : 0, allow_cancel !== false ? 1 : 0, cancellation_hours_min || 24, reschedule_hours_min || 24, price || 0, currency || 'USD', payment_required ? 1 : 0, preparation_instructions || '', follow_up_instructions || '', sort_order || 0);
  logAudit(req.admin.id, 'appt_type_create', `Created appointment type "${name}" for page ${req.params.pageId}`);
  res.json({ id });
});

// PUT /api/scheduler/appointment-types/:id
app.put('/api/scheduler/appointment-types/:id', auth, (req, res) => {
  const at = db.prepare('SELECT * FROM appointment_types WHERE id=?').get(req.params.id);
  if (!at) return res.status(404).json({ error: 'Not found' });
  const b = req.body;
  db.prepare(`UPDATE appointment_types SET name=?,description=?,color=?,duration_min=?,buffer_min_before=?,buffer_min_after=?,max_participants=?,location_type=?,location_details=?,requires_approval=?,allow_reschedule=?,allow_cancel=?,cancellation_hours_min=?,reschedule_hours_min=?,price=?,currency=?,payment_required=?,preparation_instructions=?,follow_up_instructions=?,sort_order=?,active=? WHERE id=?`)
    .run(b.name ?? at.name, b.description ?? at.description, b.color ?? at.color, b.duration_min ?? at.duration_min, b.buffer_min_before ?? at.buffer_min_before, b.buffer_min_after ?? at.buffer_min_after, b.max_participants ?? at.max_participants, b.location_type ?? at.location_type, JSON.stringify(b.location_details ?? JSON.parse(at.location_details || '{}')), b.requires_approval ?? at.requires_approval, b.allow_reschedule ?? at.allow_reschedule, b.allow_cancel ?? at.allow_cancel, b.cancellation_hours_min ?? at.cancellation_hours_min, b.reschedule_hours_min ?? at.reschedule_hours_min, b.price ?? at.price, b.currency ?? at.currency, b.payment_required ?? at.payment_required, b.preparation_instructions ?? at.preparation_instructions, b.follow_up_instructions ?? at.follow_up_instructions, b.sort_order ?? at.sort_order, b.active ?? at.active, req.params.id);
  res.json({ message: 'Updated' });
});

// DELETE /api/scheduler/appointment-types/:id
app.delete('/api/scheduler/appointment-types/:id', auth, (req, res) => {
  db.prepare('UPDATE appointment_types SET active=0 WHERE id=?').run(req.params.id);
  logAudit(req.admin.id, 'appt_type_delete', `Deactivated appointment type ${req.params.id}`);
  res.json({ message: 'Deactivated' });
});

// ── 2. Resource Booking ─────────────────────────────────────

// GET /api/scheduler/resources/:pageId
app.get('/api/scheduler/resources/:pageId', auth, (req, res) => {
  const { type, status } = req.query;
  let sql = 'SELECT * FROM resource_booking WHERE page_id=?', params = [req.params.pageId];
  if (type) { sql += ' AND resource_type=?'; params.push(type); }
  if (status) { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY start_time DESC';
  res.json(db.prepare(sql).all(...params));
});

// POST /api/scheduler/resources — Create resource booking
app.post('/api/scheduler/resources', auth, (req, res) => {
  const { page_id, resource_type, resource_id, resource_name, booked_by, purpose, start_time, end_time, notes } = req.body;
  if (!resource_id || !resource_name || !start_time || !end_time) return res.status(400).json({ error: 'Missing required fields' });
  const id = uuidv4();
  db.prepare('INSERT INTO resource_booking (id,page_id,resource_type,resource_id,resource_name,booked_by,purpose,start_time,end_time,notes) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(id, page_id, resource_type || 'room', resource_id, resource_name, booked_by || '', purpose || '', start_time, end_time, notes || '');
  insertBusyTime(page_id, 'resource', id, start_time, end_time, `Resource: ${resource_name}`, '#f59e0b');
  logAudit(req.admin.id, 'resource_book', `Booked resource ${resource_name} for ${page_id}`);
  res.json({ id });
});

// GET /api/scheduler/resources/:id/availability
app.get('/api/scheduler/resources/:id/availability', auth, (req, res) => {
  const { from, to } = req.query;
  const resource = db.prepare('SELECT * FROM resource_booking WHERE id=?').get(req.params.id);
  if (!resource) return res.status(404).json({ error: 'Resource not found' });
  const bookings = db.prepare('SELECT start_time, end_time, status, booked_by FROM resource_booking WHERE resource_id=? AND start_time>=? AND start_time<=? ORDER BY start_time')
    .all(resource.resource_id, from, to);
  res.json({ resource, bookings });
});

// POST /api/scheduler/resources/:id/book
app.post('/api/scheduler/resources/:id/book', auth, (req, res) => {
  const resource = db.prepare('SELECT * FROM resource_booking WHERE id=?').get(req.params.id);
  if (!resource) return res.status(404).json({ error: 'Not found' });
  const { start_time, end_time, booked_by, purpose, notes } = req.body;
  if (hasConflict(resource.page_id, start_time, end_time)) {
    return res.status(409).json({ error: 'Time slot conflicts with existing booking' });
  }
  const id = uuidv4();
  db.prepare('INSERT INTO resource_booking (id,page_id,resource_type,resource_id,resource_name,booked_by,purpose,start_time,end_time,status,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, resource.page_id, resource.resource_type, resource.resource_id, resource.resource_name, booked_by || '', purpose || '', start_time, end_time, 'confirmed', notes || '');
  insertBusyTime(resource.page_id, 'resource', id, start_time, end_time, `Resource: ${resource.resource_name}`, '#f59e0b');
  res.json({ id });
});

// GET /api/scheduler/resources/:id/bookings
app.get('/api/scheduler/resources/:id/bookings', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM resource_booking WHERE resource_id=? ORDER BY start_time DESC').all(req.params.id);
  res.json(rows);
});

// ── 3. Appointment Reminders ────────────────────────────────

// GET /api/scheduler/reminders/:pageId
app.get('/api/scheduler/reminders/:pageId', auth, (req, res) => {
  const rows = db.prepare(
    `SELECT r.*, b.visitor_email, b.visitor_phone, b.date, b.time_slot, at.name as appointment_name
     FROM appointment_reminders r
     LEFT JOIN bookings b ON b.id = r.booking_id
     LEFT JOIN appointment_types at ON at.id = b.service_id
     WHERE b.page_id = ? ORDER BY r.created_at DESC`
  ).all(req.params.pageId);
  res.json(rows);
});

// POST /api/scheduler/reminders
app.post('/api/scheduler/reminders', auth, (req, res) => {
  const { booking_id, channel, timing_type, timing_value, timing_unit, template_id } = req.body;
  if (!booking_id) return res.status(400).json({ error: 'booking_id required' });
  const id = uuidv4();
  db.prepare('INSERT INTO appointment_reminders (id,booking_id,channel,timing_type,timing_value,timing_unit,template_id,status) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, booking_id, channel || 'email', timing_type || 'before', timing_value || 60, timing_unit || 'minutes', template_id || '', 'pending');
  logAudit(req.admin.id, 'reminder_create', `Created reminder for booking ${booking_id}`);
  res.json({ id });
});

// PUT /api/scheduler/reminders/:id
app.put('/api/scheduler/reminders/:id', auth, (req, res) => {
  const { channel, timing_type, timing_value, timing_unit, template_id, status } = req.body;
  const reminder = db.prepare('SELECT * FROM appointment_reminders WHERE id=?').get(req.params.id);
  if (!reminder) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE appointment_reminders SET channel=?,timing_type=?,timing_value=?,timing_unit=?,template_id=?,status=? WHERE id=?')
    .run(channel ?? reminder.channel, timing_type ?? reminder.timing_type, timing_value ?? reminder.timing_value, timing_unit ?? reminder.timing_unit, template_id ?? reminder.template_id, status ?? reminder.status, req.params.id);
  res.json({ message: 'Updated' });
});

// DELETE /api/scheduler/reminders/:id
app.delete('/api/scheduler/reminders/:id', auth, (req, res) => {
  db.prepare('DELETE FROM appointment_reminders WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// POST /api/scheduler/reminders/:id/test
app.post('/api/scheduler/reminders/:id/test', auth, async (req, res) => {
  const reminder = db.prepare(`SELECT r.*, b.visitor_email, b.visitor_phone, b.date, b.time_slot, at.name as appointment_name FROM appointment_reminders r LEFT JOIN bookings b ON b.id=r.booking_id LEFT JOIN appointment_types at ON at.id=b.service_id WHERE r.id=?`).get(req.params.id);
  if (!reminder) return res.status(404).json({ error: 'Not found' });
  const subject = `Reminder: ${reminder.appointment_name || 'Appointment'} on ${reminder.date} at ${reminder.time_slot}`;
  const body = `Hello! This is a reminder for your ${reminder.appointment_name || 'appointment'} scheduled for ${reminder.date} at ${reminder.time_slot}. See you soon!`;
  await sendNotification({
    bookingId: reminder.booking_id, customerEmail: reminder.visitor_email, customerPhone: reminder.visitor_phone,
    channel: reminder.channel, subject, htmlBody: `<p>${body}</p>`, textBody: body, pageId: reminder.pageId
  });
  db.prepare('UPDATE appointment_reminders SET sent_at=datetime("now"),status="sent" WHERE id=?').run(req.params.id);
  res.json({ message: 'Test notification sent' });
});

// ── 4. Group Bookings ──────────────────────────────────────

// GET /api/scheduler/group-bookings/:pageId
app.get('/api/scheduler/group-bookings/:pageId', auth, (req, res) => {
  const { status } = req.query;
  let sql = 'SELECT * FROM group_bookings WHERE page_id=?', params = [req.params.pageId];
  if (status) { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY date DESC, time_slot DESC';
  res.json(db.prepare(sql).all(...params));
});

// POST /api/scheduler/group-bookings
app.post('/api/scheduler/group-bookings', auth, (req, res) => {
  const { page_id, service_id, host_id, max_participants, date, time_slot, duration_min, location, price_per_person, description, allow_waitlist } = req.body;
  if (!page_id || !date || !time_slot) return res.status(400).json({ error: 'page_id, date, time_slot required' });
  const id = uuidv4();
  db.prepare('INSERT INTO group_bookings (id,page_id,service_id,host_id,max_participants,date,time_slot,duration_min,location,price_per_person,description,allow_waitlist) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, page_id, service_id || '', host_id || '', max_participants || 10, date, time_slot, duration_min || 60, JSON.stringify(location || {}), price_per_person || 0, description || '', allow_waitlist !== false ? 1 : 0);
  const slotStart = `${date}T${time_slot}:00`;
  const slotEnd = new Date(new Date(slotStart).getTime() + (duration_min || 60) * 60000).toISOString();
  insertBusyTime(page_id, 'booking', id, slotStart, slotEnd, `Group: ${description || 'Session'}`, '#8b5cf6');
  logAudit(req.admin.id, 'group_booking_create', `Created group booking on ${date} at ${time_slot}`);
  wsEmit(page_id, { type: 'group_booking_new', data: { id, date, time_slot, max_participants } });
  res.json({ id });
});

// GET /api/scheduler/group-bookings/:id
app.get('/api/scheduler/group-bookings/:id', auth, (req, res) => {
  const gb = db.prepare('SELECT * FROM group_bookings WHERE id=?').get(req.params.id);
  if (!gb) return res.status(404).json({ error: 'Not found' });
  const participants = db.prepare('SELECT * FROM group_booking_participants WHERE group_booking_id=?').all(req.params.id);
  res.json({ ...gb, participants });
});

// POST /api/scheduler/group-bookings/:id/join
app.post('/api/scheduler/group-bookings/:id/join', (req, res) => {
  const gb = db.prepare('SELECT * FROM group_bookings WHERE id=?').get(req.params.id);
  if (!gb) return res.status(404).json({ error: 'Not found' });
  if (gb.status !== 'open') return res.status(400).json({ error: 'Booking not open' });
  if (gb.current_participants >= gb.max_participants) return res.status(400).json({ error: 'Booking is full' });
  const { name, email, phone, booking_id } = req.body;
  const participantId = uuidv4();
  const customerId = uuidv4();
  db.prepare('INSERT INTO group_booking_participants (id,group_booking_id,booking_id,customer_id,name,email,phone) VALUES (?,?,?,?,?,?,?)')
    .run(participantId, req.params.id, booking_id || '', customerId, name, email, phone || '');
  db.prepare('UPDATE group_bookings SET current_participants = current_participants + 1 WHERE id=?').run(req.params.id);
  const updated = db.prepare('SELECT * FROM group_bookings WHERE id=?').get(req.params.id);
  if (updated.current_participants >= updated.max_participants) {
    db.prepare('UPDATE group_bookings SET status="full" WHERE id=?').run(req.params.id);
  }
  wsEmit(gb.page_id, { type: 'group_booking_join', data: { group_booking_id: gb.id, name, current_participants: updated.current_participants } });
  res.json({ id: participantId, current_participants: updated.current_participants });
});

// POST /api/scheduler/group-bookings/:id/leave
app.post('/api/scheduler/group-bookings/:id/leave', (req, res) => {
  const gb = db.prepare('SELECT * FROM group_bookings WHERE id=?').get(req.params.id);
  if (!gb) return res.status(404).json({ error: 'Not found' });
  const { participant_id } = req.body;
  const p = db.prepare('SELECT * FROM group_booking_participants WHERE id=? AND group_booking_id=?').get(participant_id, req.params.id);
  if (!p) return res.status(404).json({ error: 'Participant not found' });
  db.prepare('DELETE FROM group_booking_participants WHERE id=?').run(participant_id);
  db.prepare('UPDATE group_bookings SET current_participants = current_participants - 1, status="open" WHERE id=?').run(req.params.id);
  wsEmit(gb.page_id, { type: 'group_booking_leave', data: { group_booking_id: gb.id } });
  res.json({ message: 'Left group booking' });
});

// POST /api/scheduler/group-bookings/:id/cancel
app.post('/api/scheduler/group-bookings/:id/cancel', auth, (req, res) => {
  const gb = db.prepare('SELECT * FROM group_bookings WHERE id=?').get(req.params.id);
  if (!gb) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE group_bookings SET status="cancelled" WHERE id=?').run(req.params.id);
  db.prepare('DELETE FROM calendar_busy_times WHERE source="booking" AND source_id=?').run(req.params.id);
  const participants = db.prepare('SELECT email, phone FROM group_booking_participants WHERE group_booking_id=?').all(req.params.id);
  (async () => {
    const subject = `Group Booking Cancelled: ${gb.date} at ${gb.time_slot}`;
    const body = `The group booking scheduled for ${gb.date} at ${gb.time_slot} has been cancelled.`;
    for (const p of participants) {
      if (p.email) {
        try { await sendEmail({ to: p.email, subject, html: `<p>${body}</p>` }); } catch(e) {}
      }
      if (p.phone) {
        try { await sendWhatsApp({ phone: p.phone, pageId: gb.page_id, message: body }); } catch(e) {}
      }
    }
  })();
  logAudit(req.admin.id, 'group_booking_cancel', `Cancelled group booking ${req.params.id}`);
  wsEmit(gb.page_id, { type: 'group_booking_cancelled', data: { id: gb.id } });
  res.json({ message: 'Cancelled' });
});

// ── 5. Booking Packages ────────────────────────────────────

// GET /api/scheduler/packages/:pageId
app.get('/api/scheduler/packages/:pageId', auth, (req, res) => {
  const { active } = req.query;
  let sql = 'SELECT * FROM booking_packages WHERE page_id=?', params = [req.params.pageId];
  if (active !== undefined) { sql += ' AND is_active=?'; params.push(active === 'true' || active === '1' ? 1 : 0); }
  sql += ' ORDER BY sort_order';
  res.json(db.prepare(sql).all(...params));
});

// POST /api/scheduler/packages
app.post('/api/scheduler/packages', auth, (req, res) => {
  const { page_id, name, description, service_ids, total_price, original_price, currency, validity_days, max_redemptions, allow_gifting, sort_order } = req.body;
  if (!page_id || !name) return res.status(400).json({ error: 'page_id and name required' });
  const id = uuidv4();
  db.prepare('INSERT INTO booking_packages (id,page_id,name,description,service_ids,total_price,original_price,currency,validity_days,max_redemptions,allow_gifting,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, page_id, name, description || '', JSON.stringify(service_ids || []), total_price || 0, original_price || 0, currency || 'USD', validity_days || 365, max_redemptions || 1, allow_gifting ? 1 : 0, sort_order || 0);
  logAudit(req.admin.id, 'package_create', `Created package "${name}"`);
  res.json({ id });
});

// PUT /api/scheduler/packages/:id
app.put('/api/scheduler/packages/:id', auth, (req, res) => {
  const pkg = db.prepare('SELECT * FROM booking_packages WHERE id=?').get(req.params.id);
  if (!pkg) return res.status(404).json({ error: 'Not found' });
  const b = req.body;
  db.prepare('UPDATE booking_packages SET name=?,description=?,service_ids=?,total_price=?,original_price=?,currency=?,validity_days=?,max_redemptions=?,allow_gifting=?,is_active=?,sort_order=? WHERE id=?')
    .run(b.name ?? pkg.name, b.description ?? pkg.description, JSON.stringify(b.service_ids ?? JSON.parse(pkg.service_ids || '[]')), b.total_price ?? pkg.total_price, b.original_price ?? pkg.original_price, b.currency ?? pkg.currency, b.validity_days ?? pkg.validity_days, b.max_redemptions ?? pkg.max_redemptions, b.allow_gifting ?? pkg.allow_gifting, b.is_active ?? pkg.is_active, b.sort_order ?? pkg.sort_order, req.params.id);
  res.json({ message: 'Updated' });
});

// DELETE /api/scheduler/packages/:id
app.delete('/api/scheduler/packages/:id', auth, (req, res) => {
  db.prepare('UPDATE booking_packages SET is_active=0 WHERE id=?').run(req.params.id);
  res.json({ message: 'Package deactivated' });
});

// POST /api/scheduler/packages/:id/redeem
app.post('/api/scheduler/packages/:id/redeem', auth, (req, res) => {
  const pkg = db.prepare('SELECT * FROM booking_packages WHERE id=?').get(req.params.id);
  if (!pkg) return res.status(404).json({ error: 'Package not found' });
  const { booking_id, customer_id } = req.body;
  const redemptions = db.prepare('SELECT count(*) as c FROM booking_package_redemptions WHERE package_id=?').get(req.params.id).c;
  if (redemptions >= pkg.max_redemptions) return res.status(400).json({ error: 'Package has reached max redemptions' });
  const redId = uuidv4();
  db.prepare('INSERT INTO booking_package_redemptions (id,package_id,booking_id,customer_id) VALUES (?,?,?,?)').run(redId, req.params.id, booking_id || '', customer_id || '');
  logAudit(req.admin.id, 'package_redeem', `Redeemed package ${req.params.id} for booking ${booking_id}`);
  res.json({ id: redId });
});

// ── 6. Time Slot Blocks ────────────────────────────────────

// GET /api/scheduler/blocks/:pageId
app.get('/api/scheduler/blocks/:pageId', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM time_slot_blocks WHERE page_id=? ORDER BY start_time').all(req.params.pageId));
});

// POST /api/scheduler/blocks
app.post('/api/scheduler/blocks', auth, (req, res) => {
  const { page_id, block_name, block_type, start_time, end_time, recurring_pattern, applies_to, staff_ids, service_ids, color, notes } = req.body;
  if (!page_id || !block_name || !start_time || !end_time) return res.status(400).json({ error: 'Required fields missing' });
  const id = uuidv4();
  db.prepare('INSERT INTO time_slot_blocks (id,page_id,block_name,block_type,start_time,end_time,recurring_pattern,applies_to,staff_ids,service_ids,color,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, page_id, block_name, block_type || 'unavailable', start_time, end_time, JSON.stringify(recurring_pattern || {}), applies_to || 'all', JSON.stringify(staff_ids || []), JSON.stringify(service_ids || []), color || '#ef4444', notes || '');
  insertBusyTime(page_id, 'block', id, start_time, end_time, block_name, color || '#ef4444');
  logAudit(req.admin.id, 'block_create', `Created block "${block_name}" for page ${page_id}`);
  res.json({ id });
});

// PUT /api/scheduler/blocks/:id
app.put('/api/scheduler/blocks/:id', auth, (req, res) => {
  const blk = db.prepare('SELECT * FROM time_slot_blocks WHERE id=?').get(req.params.id);
  if (!blk) return res.status(404).json({ error: 'Not found' });
  const b = req.body;
  db.prepare('UPDATE time_slot_blocks SET block_name=?,block_type=?,start_time=?,end_time=?,recurring_pattern=?,applies_to=?,staff_ids=?,service_ids=?,color=?,notes=? WHERE id=?')
    .run(b.block_name ?? blk.block_name, b.block_type ?? blk.block_type, b.start_time ?? blk.start_time, b.end_time ?? blk.end_time, JSON.stringify(b.recurring_pattern ?? JSON.parse(blk.recurring_pattern || '{}')), b.applies_to ?? blk.applies_to, JSON.stringify(b.staff_ids ?? JSON.parse(blk.staff_ids || '[]')), JSON.stringify(b.service_ids ?? JSON.parse(blk.service_ids || '[]')), b.color ?? blk.color, b.notes ?? blk.notes, req.params.id);
  res.json({ message: 'Updated' });
});

// DELETE /api/scheduler/blocks/:id
app.delete('/api/scheduler/blocks/:id', auth, (req, res) => {
  const blk = db.prepare('SELECT * FROM time_slot_blocks WHERE id=?').get(req.params.id);
  if (blk) {
    removeBusyTime(blk.page_id, 'block', req.params.id);
  }
  db.prepare('DELETE FROM time_slot_blocks WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// GET /api/scheduler/blocks/:pageId/availability
app.get('/api/scheduler/blocks/:pageId/availability', (req, res) => {
  const { date } = req.query;
  const dateStr = date || new Date().toISOString().split('T')[0];
  const slots = findAvailableSlots(req.params.pageId, dateStr, 30, null, 12);
  const blocks = db.prepare('SELECT * FROM time_slot_blocks WHERE page_id=?').all(req.params.pageId);
  res.json({ date: dateStr, available_slots: slots, active_blocks: blocks });
});

// ── 7. Smart Schedule Optimizer ────────────────────────────

// POST /api/scheduler/optimize/:pageId
app.post('/api/scheduler/optimize/:pageId', auth, (req, res) => {
  const { from_date, to_date } = req.body;
  const settingsRow = db.prepare('SELECT * FROM smart_schedule_optimizer WHERE page_id=?').get(req.params.pageId);
  const settings = settingsRow ? JSON.parse(settingsRow.settings || '{}') : { max_gap_minutes: 30, prefer_clusters: true, avoid_gaps: true, buffer_between_different_services: 15, prioritize_staff_utilization: true };

  const bookings = db.prepare('SELECT * FROM bookings WHERE page_id=? AND date>=? AND date<=? AND status IN ("confirmed","pending") ORDER BY date, time_slot')
    .all(req.params.pageId, from_date || new Date().toISOString().split('T')[0], to_date || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);

  const appointments = db.prepare('SELECT * FROM appointment_types WHERE page_id=? AND active=1').all(req.params.pageId);
  const apptMap = {};
  appointments.forEach(a => { apptMap[a.id] = a; });

  const suggestions = [];
  let totalGaps = 0;

  // Group by date and calculate gaps
  const byDate = {};
  bookings.forEach(b => {
    if (!byDate[b.date]) byDate[b.date] = [];
    byDate[b.date].push(b);
  });

  for (const [date, dayBookings] of Object.entries(byDate)) {
    dayBookings.sort((a, b) => a.time_slot.localeCompare(b.time_slot));
    for (let i = 0; i < dayBookings.length - 1; i++) {
      const curr = new Date(`${date}T${dayBookings[i].time_slot}:00`);
      const next = new Date(`${date}T${dayBookings[i+1].time_slot}:00`);
      const gap = (next - curr) / 60000;
      const currSvc = apptMap[dayBookings[i].service_id];
      const nextSvc = apptMap[dayBookings[i+1].service_id];
      const combinedDuration = (currSvc?.duration_min || 0) + (nextSvc?.duration_min || 0);
      if (gap > (settings.max_gap_minutes || 30) && gap < combinedDuration) {
        totalGaps += gap;
        suggestions.push({
          date, type: 'gap',
          from: dayBookings[i].time_slot, to: dayBookings[i+1].time_slot, gap_minutes: gap,
          suggestion: `Consider moving the ${nextSvc?.name || 'next appointment'} earlier to reduce the ${Math.round(gap)}-minute gap`,
          priority: gap > 60 ? 'high' : 'medium'
        });
      }
    }
  }

  // Check for clustering
  if (settings.prefer_clusters) {
    const dates = Object.keys(byDate);
    if (dates.length > 1) {
      for (const d of dates) {
        const count = byDate[d].length;
        if (count === 1) {
          suggestions.push({
            date: d, type: 'clustering',
            suggestion: `Only 1 booking on ${d}. Consider promoting availability on busier days to balance load.`,
            priority: 'low'
          });
        }
      }
    }
  }

  const now = new Date().toISOString();
  db.prepare('INSERT OR REPLACE INTO smart_schedule_optimizer (id,page_id,settings,last_optimized_at,created_at) VALUES (?,?,?,?,COALESCE((SELECT created_at FROM smart_schedule_optimizer WHERE page_id=?), datetime("now")))')
    .run(uuidv4(), req.params.pageId, JSON.stringify(settings), now, req.params.pageId);

  logAudit(req.admin.id, 'optimize_run', `Ran optimization for page ${req.params.pageId}`);
  res.json({ total_bookings: bookings.length, total_gaps_minutes: totalGaps, suggestions_count: suggestions.length, suggestions });
});

// GET /api/scheduler/optimize/:pageId/settings
app.get('/api/scheduler/optimize/:pageId/settings', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM smart_schedule_optimizer WHERE page_id=?').get(req.params.pageId);
  res.json({ settings: row ? JSON.parse(row.settings || '{}') : {} });
});

// PUT /api/scheduler/optimize/:pageId/settings
app.put('/api/scheduler/optimize/:pageId/settings', auth, (req, res) => {
  const existing = db.prepare('SELECT * FROM smart_schedule_optimizer WHERE page_id=?').get(req.params.pageId);
  if (existing) {
    db.prepare('UPDATE smart_schedule_optimizer SET settings=?,last_optimized_at=datetime("now") WHERE page_id=?').run(JSON.stringify(req.body), req.params.pageId);
  } else {
    db.prepare('INSERT INTO smart_schedule_optimizer (id,page_id,settings) VALUES (?,?,?)').run(uuidv4(), req.params.pageId, JSON.stringify(req.body));
  }
  res.json({ message: 'Settings saved' });
});

// GET /api/scheduler/optimize/:pageId/results
app.get('/api/scheduler/optimize/:pageId/results', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM smart_schedule_optimizer WHERE page_id=?').get(req.params.pageId);
  if (!row) return res.json({ results: null });
  res.json({ last_optimized_at: row.last_optimized_at, settings: JSON.parse(row.settings || '{}') });
});

// ── 8. Smart Suggestions ───────────────────────────────────

// GET /api/scheduler/suggestions/:customerId
app.get('/api/scheduler/suggestions/:customerId', (req, res) => {
  const pageId = req.query.pageId;
  if (!pageId) return res.status(400).json({ error: 'pageId query param required' });
  const rows = db.prepare('SELECT * FROM smart_suggestions WHERE customer_id=? AND page_id=? AND dismissed_at IS NULL AND shown_at IS NULL ORDER BY confidence_score DESC, created_at DESC').all(req.params.customerId, pageId);
  // Generate fresh suggestions if none exist
  if (rows.length === 0) {
    const fresh = generateSmartSuggestions(pageId, req.params.customerId);
    const inserted = fresh.map(s => {
      const id = uuidv4();
      db.prepare('INSERT INTO smart_suggestions (id,page_id,customer_id,suggestion_type,suggestion_data,confidence_score) VALUES (?,?,?,?,?,?)')
        .run(id, pageId, req.params.customerId, s.type, JSON.stringify(s.data), s.confidence_score);
      return { id, ...s };
    });
    return res.json(inserted);
  }
  res.json(rows);
});

// POST /api/scheduler/suggestions/:id/click
app.post('/api/scheduler/suggestions/:id/click', (req, res) => {
  db.prepare('UPDATE smart_suggestions SET clicked_at=datetime("now"),converted=? WHERE id=?').run(req.body.converted ? 1 : 0, req.params.id);
  res.json({ message: 'Recorded' });
});

// POST /api/scheduler/suggestions/:id/dismiss
app.post('/api/scheduler/suggestions/:id/dismiss', (req, res) => {
  db.prepare('UPDATE smart_suggestions SET dismissed_at=datetime("now") WHERE id=?').run(req.params.id);
  res.json({ message: 'Dismissed' });
});

// ── 9. Calendar Busy Times ──────────────────────────────────

// GET /api/scheduler/busy-times/:pageId
app.get('/api/scheduler/busy-times/:pageId', (req, res) => {
  const { from, to } = req.query;
  let sql = 'SELECT * FROM calendar_busy_times WHERE page_id=?', params = [req.params.pageId];
  if (from) { sql += ' AND start_time >= ?'; params.push(from); }
  if (to) { sql += ' AND end_time <= ?'; params.push(to); }
  sql += ' ORDER BY start_time ASC';
  res.json(db.prepare(sql).all(...params));
});

// POST /api/scheduler/busy-times
app.post('/api/scheduler/busy-times', auth, (req, res) => {
  const { page_id, source, source_id, start_time, end_time, title, color } = req.body;
  if (!page_id || !start_time || !end_time) return res.status(400).json({ error: 'page_id, start_time, end_time required' });
  const id = insertBusyTime(page_id, source || 'block', source_id || '', start_time, end_time, title || '', color || '#ef4444');
  logAudit(req.admin.id, 'busy_time_create', `Added busy time for page ${page_id}`);
  res.json({ id });
});

// DELETE /api/scheduler/busy-times/:id
app.delete('/api/scheduler/busy-times/:id', auth, (req, res) => {
  const bt = db.prepare('SELECT * FROM calendar_busy_times WHERE id=?').get(req.params.id);
  if (bt) db.prepare('DELETE FROM calendar_busy_times WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── 10. Intelligent Scheduling ──────────────────────────────

// POST /api/scheduler/intelligent/find-best-slot
app.post('/api/scheduler/intelligent/find-best-slot', (req, res) => {
  const { page_id, service_id, preferred_date, duration_min, exclude_dates } = req.body;
  if (!page_id || !preferred_date) return res.status(400).json({ error: 'page_id and preferred_date required' });
  const appt = service_id ? db.prepare('SELECT * FROM appointment_types WHERE id=?').get(service_id) : null;
  const dur = duration_min || appt?.duration_min || 30;
  const slots = findAvailableSlots(page_id, preferred_date, dur, service_id, 8);
  const allDates = [];
  let d = new Date(preferred_date + 'T00:00:00');
  const exclude = exclude_dates || [];
  for (let i = 0; i < 14 && allDates.length < 10; i++) {
    const ds = d.toISOString().split('T')[0];
    if (!exclude.includes(ds)) {
      const daySlots = findAvailableSlots(page_id, ds, dur, service_id, 3);
      if (daySlots.length > 0) allDates.push({ date: ds, slots: daySlots });
    }
    d = new Date(d.getTime() + 86400000);
  }
  res.json({
    preferred_date_slots: slots,
    upcoming_dates: allDates,
    appointment_type: appt ? { id: appt.id, name: appt.name, duration_min: appt.duration_min } : null
  });
});

// POST /api/scheduler/intelligent/auto-reschedule
app.post('/api/scheduler/intelligent/auto-reschedule', (req, res) => {
  const { page_id, booking_id, exclude_dates } = req.body;
  const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(booking_id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  const exclude = exclude_dates || [];
  const dur = booking.duration_min || 30;
  const allDates = [];
  let d = new Date();
  for (let i = 1; i <= 14 && allDates.length < 5; i++) {
    const ds = d.toISOString().split('T')[0];
    if (!exclude.includes(ds) && ds !== booking.date) {
      const slots = findAvailableSlots(page_id, ds, dur, booking.service_id, 2);
      if (slots.length > 0) allDates.push({ date: ds, slots });
    }
    d = new Date(d.getTime() + 86400000);
  }
  res.json({ current_booking: { date: booking.date, time_slot: booking.time_slot }, suggested_dates: allDates });
});

// ── 11. Waiting List ───────────────────────────────────────

// GET /api/scheduler/waitlist/:pageId
app.get('/api/scheduler/waitlist/:pageId', auth, (req, res) => {
  const { status, service_id } = req.query;
  let sql = 'SELECT * FROM booking_waiting_list WHERE page_id=?', params = [req.params.pageId];
  if (status) { sql += ' AND status=?'; params.push(status); }
  if (service_id) { sql += ' AND service_id=?'; params.push(service_id); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

// POST /api/scheduler/waitlist
app.post('/api/scheduler/waitlist', (req, res) => {
  const { page_id, service_id, resource_id, preferred_date, preferred_time_slots, customer_name, customer_email, customer_phone, notes } = req.body;
  if (!page_id || !customer_name) return res.status(400).json({ error: 'page_id and customer_name required' });
  const id = uuidv4();
  const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
  db.prepare('INSERT INTO booking_waiting_list (id,page_id,service_id,resource_id,preferred_date,preferred_time_slots,customer_name,customer_email,customer_phone,notes,status,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, page_id, service_id || '', resource_id || '', preferred_date || '', JSON.stringify(preferred_time_slots || []), customer_name, customer_email, customer_phone, notes || '', 'waiting', expiresAt);
  res.json({ id, expires_at: expiresAt });
});

// PUT /api/scheduler/waitlist/:id/notify
app.put('/api/scheduler/waitlist/:id/notify', auth, (req, res) => {
  const entry = db.prepare('SELECT * FROM booking_waiting_list WHERE id=?').get(req.params.id);
  if (!entry) return res.status(404).json({ error: 'Not found' });
  if (entry.status !== 'waiting') return res.status(400).json({ error: 'Entry not in waiting status' });
  db.prepare('UPDATE booking_waiting_list SET status="notified",notified_at=datetime("now") WHERE id=?').run(req.params.id);
  if (entry.customer_phone) {
    (async () => {
      try {
        await sendWhatsApp({ phone: entry.customer_phone, pageId: entry.page_id, message: `A slot just opened up! Reply now to book.` });
      } catch(e) {}
    })();
  }
  wsEmit(entry.page_id, { type: 'waitlist_notified', data: { id: entry.id, customer_name: entry.customer_name } });
  res.json({ message: 'Notified' });
});

// ── 12. Dashboard Stats ────────────────────────────────────

// GET /api/scheduler/stats/:pageId
app.get('/api/scheduler/stats/:pageId', auth, (req, res) => {
  const pageId = req.params.pageId;
  const { from, to } = req.query;
  const hasRange = !!(from && to);
  const dateFilter = hasRange ? `AND date BETWEEN ? AND ?` : '';
  const dateParams = hasRange ? [from, to] : [];

  const totalBookings = db.prepare(`SELECT count(*) as c FROM bookings WHERE page_id=? ${dateFilter}`).get(pageId, ...dateParams).c;
  const totalRevenue = db.prepare(`SELECT sum(price) as s FROM bookings WHERE page_id=? ${dateFilter}`).get(pageId, ...dateParams).s || 0;
  const totalApptTypes = db.prepare('SELECT count(*) as c FROM appointment_types WHERE page_id=? AND active=1').get(pageId).c;
  const totalGroups = db.prepare(`SELECT count(*) as c FROM group_bookings WHERE page_id=? ${dateFilter}`).get(pageId, ...dateParams).c;
  const totalResources = db.prepare(`SELECT count(*) as c FROM resource_booking WHERE page_id=? ${dateFilter}`).get(pageId, ...dateParams).c;
  const waitlistCount = db.prepare('SELECT count(*) as c FROM booking_waiting_list WHERE page_id=? AND status="waiting"').get(pageId).c;
  const activePackages = db.prepare('SELECT count(*) as c FROM booking_packages WHERE page_id=? AND is_active=1').get(pageId).c;
  const totalBlocks = db.prepare('SELECT count(*) as c FROM time_slot_blocks WHERE page_id=?').get(pageId).c;
  const reminderCount = hasRange
    ? db.prepare(`SELECT count(*) as c FROM appointment_reminders WHERE booking_id IN (SELECT id FROM bookings WHERE page_id=? ${dateFilter})`).get(pageId, ...dateParams).c
    : db.prepare(`SELECT count(*) as c FROM appointment_reminders WHERE booking_id IN (SELECT id FROM bookings WHERE page_id=?)`).get(pageId).c;

  const byStatus = db.prepare(`SELECT status, count(*) as c FROM bookings WHERE page_id=? ${dateFilter} GROUP BY status`).all(pageId, ...dateParams);
  const byApptType = db.prepare(`SELECT at.name, count(*) as c FROM bookings b LEFT JOIN appointment_types at ON at.id = b.service_id WHERE b.page_id=? ${dateFilter} GROUP BY b.service_id`).all(pageId, ...dateParams);

  res.json({
    total_bookings: totalBookings,
    total_revenue: totalRevenue,
    appointment_types: totalApptTypes,
    group_bookings: totalGroups,
    resource_bookings: totalResources,
    waitlist_count: waitlistCount,
    active_packages: activePackages,
    time_blocks: totalBlocks,
    reminders_scheduled: reminderCount,
    by_status: byStatus,
    by_appointment_type: byApptType
  });
});

// ── 13. Appointment Type Availability (public) ─────────────

// GET /api/scheduler/appointment-types/:pageId/availability
app.get('/api/scheduler/appointment-types/:pageId/availability', (req, res) => {
  const { date } = req.query;
  const apptTypes = db.prepare('SELECT * FROM appointment_types WHERE page_id=? AND active=1').all(req.params.pageId);
  if (!date) {
    return res.json({ appointment_types: apptTypes, slots: {} });
  }
  const slotsByAppt = {};
  apptTypes.forEach(at => {
    slotsByAppt[at.id] = findAvailableSlots(req.params.pageId, date, at.duration_min, at.id, 6);
  });
  res.json({ appointment_types: apptTypes, date, slots: slotsByAppt });
});

// ============================================================
//  EVENT HANDLERS — Webhook/Booking Actions
// ============================================================

// Event dispatcher — call after every booking mutation
// Usage: schedulerEvent('booking.created', { id: bookingId, page_id: pageId });
// Or call schedulerEvent('booking.cancelled', { id: bookingId });
function dispatchBookingEvent(event, data) {
  // Resolve pageId from data or by looking up the booking
  let pageId = data.page_id;
  if (!pageId && data.id) {
    const b = db.prepare('SELECT page_id FROM bookings WHERE id=?').get(data.id);
    if (b) pageId = b.page_id;
  }
  if (!pageId && data.booking_id) {
    const b = db.prepare('SELECT page_id FROM bookings WHERE id=?').get(data.booking_id);
    if (b) pageId = b.page_id;
  }
  if (pageId) wsEmit(pageId, { type: 'scheduler_event', event, data });

  switch (event) {
    case 'booking.created': {
      const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(data.id);
      if (!booking) break;
      const appt = db.prepare('SELECT * FROM appointment_types WHERE id=?').get(booking.service_id);
      const slotStart = `${booking.date}T${booking.time_slot}:00`;
      const dur = booking.duration_min || (appt?.duration_min || 30);
      const slotEnd = new Date(new Date(slotStart).getTime() + dur * 60000).toISOString();

      // Create busy time
      insertBusyTime(booking.page_id, 'booking', booking.id, slotStart, slotEnd, `Booking: ${booking.visitor_name}`, appt?.color || '#3b82f6');

      // Create default reminders for the booking
      const reminders = [
        { channel: 'email', timing_type: 'before', timing_value: 24, timing_unit: 'hours' },
        { channel: 'email', timing_type: 'before', timing_value: 1, timing_unit: 'hours' }
      ];
      reminders.forEach(r => {
        const rid = uuidv4();
        db.prepare('INSERT INTO appointment_reminders (id,booking_id,channel,timing_type,timing_value,timing_unit,status) VALUES (?,?,?,?,?,?,?)')
          .run(rid, booking.id, r.channel, r.timing_type, r.timing_value, r.timing_unit, 'pending');
      });

      // Generate suggestions
      const fresh = generateSmartSuggestions(booking.page_id, booking.visitor_email);
      fresh.forEach(s => {
        db.prepare('INSERT INTO smart_suggestions (id,page_id,customer_id,suggestion_type,suggestion_data,confidence_score) VALUES (?,?,?,?,?,?)')
          .run(uuidv4(), booking.page_id, booking.visitor_email, s.type, JSON.stringify(s.data), s.confidence_score);
      });

      // Send confirmation
      if (appt) {
        (async () => {
          try {
            await sendEmail({
              to: booking.visitor_email,
              subject: `Booking Confirmed: ${appt.name} on ${booking.date} at ${booking.time_slot}`,
              html: `<h2>Booking Confirmed!</h2><p>Hi ${booking.visitor_name},</p><p>Your <strong>${appt.name}</strong> is confirmed for <strong>${booking.date} at ${booking.time_slot}</strong>.</p>${appt.follow_up_instructions ? `<p><strong>Instructions:</strong> ${appt.follow_up_instructions}</p>` : ''}<p>See you soon!</p>`
            });
          } catch (e) { console.error('[Booking Event] Email error:', e.message); }
        })();
      }
      break;
    }

    case 'booking.cancelled': {
      const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(data.id);
      if (booking) {
        removeBusyTime(booking.page_id, 'booking', booking.id);
        // Check waitlist for the same date
        const waitlist = db.prepare('SELECT * FROM booking_waiting_list WHERE page_id=? AND status="waiting" ORDER BY created_at ASC LIMIT 5').all(booking.page_id);
        waitlist.forEach(w => {
          if (w.preferred_date === booking.date) {
            wsEmit(booking.page_id, { type: 'waitlist_spot_available', data: { waitlist_id: w.id, date: w.preferred_date, customer_name: w.customer_name } });
          }
        });
      }
      break;
    }

    case 'booking.updated': {
      const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(data.id);
      if (booking) {
        removeBusyTime(booking.page_id, 'booking', booking.id);
        const appt = db.prepare('SELECT * FROM appointment_types WHERE id=?').get(booking.service_id);
        const slotStart = `${booking.date}T${booking.time_slot}:00`;
        const dur = booking.duration_min || (appt?.duration_min || 30);
        const slotEnd = new Date(new Date(slotStart).getTime() + dur * 60000).toISOString();
        insertBusyTime(booking.page_id, 'booking', booking.id, slotStart, slotEnd, `Booking: ${booking.visitor_name} (updated)`, appt?.color || '#f59e0b');
      }
      break;
    }

    default:
      break;
  }
}

// Expose the dispatcher as a global so other patches / server.js can hook into it
global.schedulerEvent = dispatchBookingEvent;

// ============================================================
//  SCHEDULER ERROR HANDLING MIDDLEWARE
// ============================================================

app.use((err, req, res, next) => {
  console.error('[Scheduler] Error:', err.message);
  res.status(500).json({ error: 'Internal scheduling error', message: err.message });
});

console.log('[Scheduler] Advanced scheduling engine initialized with 12 tables and 40+ routes');
