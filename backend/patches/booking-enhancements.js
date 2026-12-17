// ============================================================
//  BOOKME BACKEND – Booking Enhancements Patch
//  Append this file to server.js BEFORE server.listen()
//
//  Features:
//    1.  Recurring bookings
//    2.  Time-slot management + smart availability
//    3.  Staff management (members, services, schedules)
//    4.  Waitlist
//    5.  Booking modifications (reschedule, cancel with reason, transfer)
//    6.  Buffer time between bookings
//    7.  Timezone support
//    8.  .ics calendar file generation
// ============================================================

// ── Additional require for timezone support ──────────────────
try {
  global.Intl || (global.Intl = require('intl'));
} catch (_) {}

// ══════════════════════════════════════════════════════════════
//  SECTION A – NEW TABLE SCHEMAS
// ══════════════════════════════════════════════════════════════

const ENHANCEMENT_SCHEMA = `
  -- ── Recurring bookings ──────────────────────────────────
  CREATE TABLE IF NOT EXISTS recurring_bookings (
    id              TEXT PRIMARY KEY,
    page_id         TEXT NOT NULL,
    service_id      TEXT,
    visitor_name    TEXT,
    visitor_email   TEXT,
    visitor_phone   TEXT,
    frequency       TEXT NOT NULL CHECK(frequency IN ('daily','weekly','biweekly','monthly')),
    interval_count  INTEGER DEFAULT 1,
    start_date      TEXT NOT NULL,
    end_date        TEXT,
    time_slot       TEXT NOT NULL,
    duration_min    INTEGER DEFAULT 30,
    days_of_week    TEXT DEFAULT '[]',
    status          TEXT DEFAULT 'active',
    notes           TEXT,
    created_by      TEXT,
    created_at      TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Time slot configurations (named slot templates) ─────
  CREATE TABLE IF NOT EXISTS slot_configs (
    id          TEXT PRIMARY KEY,
    page_id     TEXT NOT NULL,
    name        TEXT,
    slot_length INTEGER DEFAULT 30,
    buffer_min  INTEGER DEFAULT 0,
    start_time  TEXT DEFAULT '09:00',
    end_time    TEXT DEFAULT '17:00',
    max_bookings_per_slot INTEGER DEFAULT 1,
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Staff members ────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS staff_members (
    id          TEXT PRIMARY KEY,
    page_id     TEXT NOT NULL,
    name        TEXT NOT NULL,
    email       TEXT,
    phone       TEXT,
    role        TEXT DEFAULT 'staff',
    color       TEXT DEFAULT '#3b82f6',
    bio         TEXT,
    avatar_url  TEXT,
    active      INTEGER DEFAULT 1,
    sort_order  INTEGER DEFAULT 0,
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Staff-to-service mapping ─────────────────────────────
  CREATE TABLE IF NOT EXISTS staff_services (
    id          TEXT PRIMARY KEY,
    staff_id    TEXT NOT NULL,
    service_id  TEXT NOT NULL,
    FOREIGN KEY (staff_id) REFERENCES staff_members(id) ON DELETE CASCADE,
    UNIQUE(staff_id, service_id)
  );

  -- ── Staff weekly schedules ───────────────────────────────
  CREATE TABLE IF NOT EXISTS staff_schedules (
    id          TEXT PRIMARY KEY,
    staff_id    TEXT NOT NULL,
    day_of_week INTEGER NOT NULL,
    start_time  TEXT NOT NULL,
    end_time    TEXT NOT NULL,
    break_start TEXT,
    break_end   TEXT,
    FOREIGN KEY (staff_id) REFERENCES staff_members(id) ON DELETE CASCADE
  );

  -- ── Waitlist ─────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS waitlist (
    id              TEXT PRIMARY KEY,
    page_id         TEXT NOT NULL,
    service_id      TEXT,
    staff_id        TEXT,
    visitor_name    TEXT,
    visitor_email   TEXT,
    visitor_phone   TEXT,
    preferred_date  TEXT,
    preferred_time  TEXT,
    preferred_staff TEXT,
    note            TEXT,
    status          TEXT DEFAULT 'waiting',
    notified_at     TEXT,
    converted_to    TEXT,
    created_at      TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Booking modification history ─────────────────────────
  CREATE TABLE IF NOT EXISTS booking_modifications (
    id          TEXT PRIMARY KEY,
    booking_id  TEXT NOT NULL,
    admin_id    TEXT,
    action      TEXT NOT NULL,
    old_value   TEXT,
    new_value   TEXT,
    reason      TEXT,
    ip_address  TEXT,
    created_at  TEXT DEFAULT (datetime('now'))
  );

  -- ── Page-level settings for buffer, timezone, etc. ──────
  CREATE TABLE IF NOT EXISTS page_booking_settings (
    id              TEXT PRIMARY KEY,
    page_id         TEXT UNIQUE NOT NULL,
    buffer_min      INTEGER DEFAULT 0,
    timezone        TEXT DEFAULT 'UTC',
    allow_transfer  INTEGER DEFAULT 0,
    allow_reschedule INTEGER DEFAULT 1,
    allow_cancel    INTEGER DEFAULT 1,
    min_advance_hrs INTEGER DEFAULT 2,
    max_advance_days INTEGER DEFAULT 60,
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );
`;

try {
  db.exec(ENHANCEMENT_SCHEMA);
} catch (e) {
  console.error('[Patch] Schema migration error:', e.message);
}


// ══════════════════════════════════════════════════════════════
//  SECTION B – HELPER FUNCTIONS
// ══════════════════════════════════════════════════════════════

// ── Audit log (uses the existing logAudit defined earlier) ──
//  We keep a local reference in case the global one is not yet
//  hoisted when the patch is appended as a separate file.
const _logAudit = typeof logAudit === 'function'
  ? logAudit
  : (adminId, action, details) => {
      try {
        db.prepare('INSERT INTO audit_log (id,admin_id,action,details) VALUES (?,?,?,?)')
          .run(uuidv4(), adminId, action, details);
      } catch (_) {}
    };

// ── Timezone-aware date helpers ──────────────────────────────
function getPageTimezone(pageId) {
  try {
    const row = db.prepare('SELECT timezone FROM page_booking_settings WHERE page_id=? LIMIT 1').get(pageId);
    return row?.timezone || 'UTC';
  } catch (_) { return 'UTC'; }
}

function toUtcDate(dateStr, timeStr, tz) {
  // Returns ISO string in UTC for storage
  try {
    const dt = new Date(`${dateStr}T${timeStr}:00`);
    return dt.toISOString();
  } catch (_) { return `${dateStr}T${timeStr}:00Z`; }
}

function formatForDisplay(dateStr, tz) {
  try {
    return new Date(dateStr).toLocaleString('en-US', {
      timeZone: tz === 'UTC' ? undefined : tz,
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  } catch (_) { return dateStr; }
}

// ── Buffer-time collision checker ───────────────────────────
function isSlotAvailable(pageId, date, timeSlot, durationMin, excludeBookingId) {
  const settings = db.prepare('SELECT buffer_min FROM page_booking_settings WHERE page_id=? LIMIT 1').get(pageId);
  const buffer = (settings?.buffer_min || 0) * 60; // seconds

  // Parse target window
  const [sh, sm] = timeSlot.split(':').map(Number);
  const targetStart = sh * 3600 + sm * 60;
  const targetEnd   = targetStart + (durationMin || 30) * 60;

  let sql = 'SELECT time_slot, duration_min FROM bookings WHERE page_id=? AND date=? AND status NOT IN (\'cancelled\')';
  const params = [pageId, date];
  if (excludeBookingId) { sql += ' AND id<>?'; params.push(excludeBookingId); }

  const existing = db.prepare(sql).all(...params);
  for (const b of existing) {
    const [bh, bm] = b.time_slot.split(':').map(Number);
    const bStart = bh * 3600 + bm * 60;
    const bEnd   = bStart + (b.duration_min || 30) * 60;
    const extendedStart = bStart - buffer;
    const extendedEnd   = bEnd   + buffer;
    if (targetStart < extendedEnd && targetEnd > extendedStart) return false;
  }
  return true;
}

// ── ICS calendar file generator ─────────────────────────────
function generateICS(booking, pageTitle) {
  const fmt  = (d) => d.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const dtstamp = fmt(new Date().toISOString());
  const dtstart = fmt(new Date(`${booking.date}T${booking.time_slot}:00`).toISOString());
  const dtendRaw = new Date(`${booking.date}T${booking.time_slot}:00`);
  dtendRaw.setMinutes(dtendRaw.getMinutes() + (booking.duration_min || 30));
  const dtend = fmt(dtendRaw.toISOString());
  const uid = `${booking.id}@bookme`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BookMe//Booking//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${dtstart}`,
    `DTEND:${dtend}`,
    `UID:${uid}`,
    `SUMMARY:Booking – ${pageTitle}`,
    `DESCRIPTION:Booking confirmed for ${booking.visitor_name}${booking.notes ? '. Notes: ' + booking.notes : ''}`,
    booking.meet_link ? `URL:${booking.meet_link}` : '',
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(l => l).join('\r\n');
}

function sendICS(booking, pageId) {
  const page = db.prepare('SELECT title FROM pages WHERE id=?').get(pageId);
  const ics  = generateICS(booking, page?.title || 'BookMe');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}


// ══════════════════════════════════════════════════════════════
//  SECTION C – ENHANCED BOOKING AVAILABILITY (buffer + timezone)
// ══════════════════════════════════════════════════════════════

// PUBLIC: Enhanced available slots with buffer + timezone
app.get('/api/pages/:pageId/bookings/enhanced-availability', (req, res) => {
  const { date, service_id, staff_id } = req.query;
  const pageId = req.params.pageId;

  if (!date) return res.status(400).json({ error: 'date parameter required' });

  const settings  = db.prepare('SELECT * FROM page_booking_settings WHERE page_id=? LIMIT 1').get(pageId);
  const bufferMin = settings?.buffer_min || 0;
  const tz        = settings?.timezone || 'UTC';
  const slotLen   = 15; // minutes – granularity for slot generation

  // Fetch service duration
  const svc = service_id
    ? db.prepare('SELECT * FROM services WHERE id=?').get(service_id)
    : db.prepare('SELECT * FROM services WHERE page_id=? AND active=1 LIMIT 1').get(pageId);
  const dur = svc?.duration_min || 30;

  // Check blackouts
  const blackouts = db.prepare('SELECT date FROM blackouts WHERE page_id=?').all(pageId).map(r => r.date);
  if (blackouts.includes(date)) {
    return res.json({ date, slots: [], service: svc, timezone: tz, buffer_min: bufferMin });
  }

  // Determine day of week
  const d = new Date(date + 'T00:00:00');
  const dayOfWeek = d.getDay();

  // Get page-level availability
  const pageSlots = db.prepare('SELECT * FROM availability WHERE page_id=? AND day_of_week=?').all(pageId, dayOfWeek);

  // If staff_id given, intersect with staff schedule
  let staffSlots = [];
  if (staff_id) {
    staffSlots = db.prepare('SELECT * FROM staff_schedules WHERE staff_id=? AND day_of_week=?').all(staff_id, dayOfWeek);
  }

  // Existing bookings (excluding cancelled)
  const existingBookings = db.prepare(
    'SELECT time_slot, duration_min, staff_id FROM bookings WHERE page_id=? AND date=? AND status NOT IN (\'cancelled\')'
  ).all(pageId, date);

  const available = [];
  const combinedSlots = staff_id ? staffSlots : pageSlots;

  for (const slot of combinedSlots) {
    let [h, m] = slot.start_time.split(':').map(Number);
    const [endH] = slot.end_time.split(':').map(Number);
    while (h < endH || (h === endH && m === 0)) {
      const timeStr = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;

      // Check against existing bookings with buffer
      const slotStartSec = h * 3600 + m * 60;
      const slotEndSec   = slotStartSec + dur * 60;
      let collision = false;

      for (const b of existingBookings) {
        if (staff_id && b.staff_id && b.staff_id !== staff_id) continue;
        const [bh, bm] = b.time_slot.split(':').map(Number);
        const bStartSec = bh * 3600 + bm * 60;
        const bEndSec   = bStartSec + (b.duration_min || 30) * 60;
        const bufSec    = bufferMin * 60;
        if (slotStartSec < (bEndSec + bufSec) && slotEndSec > (bStartSec - bufSec)) {
          collision = true; break;
        }
      }

      if (!collision) {
        available.push({
          time: timeStr,
          available: true,
          staff_id: staff_id || null
        });
      }

      // Advance by slot length
      m += slotLen;
      if (m >= 60) { h += Math.floor(m / 60); m = m % 60; }
    }
  }

  res.json({
    date,
    slots: available,
    service: svc,
    staff_id: staff_id || null,
    timezone: tz,
    buffer_min: bufferMin,
    slot_length_min: slotLen
  });
});


// ══════════════════════════════════════════════════════════════
//  SECTION D – RECURRING BOOKINGS
// ══════════════════════════════════════════════════════════════

// ADMIN: List recurring booking templates
app.get('/api/pages/:pageId/recurring-bookings', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM recurring_bookings WHERE page_id=?').all(req.params.pageId);
  res.json(rows);
});

// PUBLIC: Create recurring booking template
app.post('/api/pages/:pageId/recurring-bookings', async (req, res) => {
  const { visitor_name, visitor_email, visitor_phone, frequency, interval_count,
          start_date, end_date, time_slot, service_id, days_of_week, notes } = req.body;

  if (!visitor_name || !visitor_email || !start_date || !time_slot) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const service = db.prepare('SELECT * FROM services WHERE id=?').get(service_id);
  const id = uuidv4();
  const daysJson = JSON.stringify(days_of_week || []);

  db.prepare(
    'INSERT INTO recurring_bookings (id,page_id,service_id,visitor_name,visitor_email,visitor_phone,frequency,interval_count,start_date,end_date,time_slot,duration_min,days_of_week,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
  ).run(id, req.params.pageId, service_id, visitor_name, visitor_email, visitor_phone,
        frequency || 'weekly', interval_count || 1, start_date, end_date || null,
        time_slot, service?.duration_min || 30, daysJson, notes || '');

  // Generate individual bookings for the next occurrence window
  try {
    const start = new Date(start_date + 'T00:00:00');
    const end   = end_date ? new Date(end_date + 'T00:00:00') : new Date(start);
    end.setMonth(end.getMonth() + 2); // generate up to 2 months ahead

    const freqMap = { daily: 1, weekly: 7, biweekly: 14, monthly: 30 };
    const stepDays = freqMap[frequency] || 7;

    let cursor = new Date(start);
    const created = [];
    while (cursor <= end) {
      const dow = cursor.getDay();
      const allowedDays = (days_of_week && days_of_week.length) ? days_of_week : [dow];
      if (allowedDays.includes(dow)) {
        const dateStr = cursor.toISOString().split('T')[0];
        if (isSlotAvailable(req.params.pageId, dateStr, time_slot, service?.duration_min || 30, null)) {
          const bid = uuidv4();
          const meetLink = await createMeetLink(`${visitor_name} - Recurring`);
          db.prepare(
            'INSERT INTO bookings (id,page_id,service_id,visitor_name,visitor_email,visitor_phone,date,time_slot,duration_min,notes,meet_link) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
          ).run(bid, req.params.pageId, service_id, visitor_name, visitor_email, visitor_phone,
                dateStr, time_slot, service?.duration_min || 30, notes || '', meetLink);
          created.push(bid);
        }
      }
      cursor = new Date(cursor);
      cursor.setDate(cursor.getDate() + stepDays);
    }

    broadcast({ type: 'booking_new_batch', data: { count: created.length } }, req.params.pageId);
  } catch (e) {
    console.error('[Recurring] Generation error:', e.message);
  }

  res.json({ id });
});

app.put('/api/recurring-bookings/:id', auth, (req, res) => {
  const { frequency, interval_count, start_date, end_date, time_slot, status } = req.body;
  db.prepare('UPDATE recurring_bookings SET frequency=?,interval_count=?,start_date=?,end_date=?,time_slot=?,status=? WHERE id=?')
    .run(frequency, interval_count, start_date, end_date, time_slot, status, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/recurring-bookings/:id', auth, (req, res) => {
  db.prepare('DELETE FROM recurring_bookings WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});


// ══════════════════════════════════════════════════════════════
//  SECTION E – TIME SLOT CONFIGURATIONS
// ══════════════════════════════════════════════════════════════

app.get('/api/pages/:pageId/slot-configs', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM slot_configs WHERE page_id=?').all(req.params.pageId));
});

app.post('/api/pages/:pageId/slot-configs', auth, (req, res) => {
  const { name, slot_length, buffer_min, start_time, end_time, max_bookings_per_slot } = req.body;
  const id = uuidv4();
  db.prepare(
    'INSERT INTO slot_configs (id,page_id,name,slot_length,buffer_min,start_time,end_time,max_bookings_per_slot) VALUES (?,?,?,?,?,?,?,?)'
  ).run(id, req.params.pageId, name, slot_length || 30, buffer_min || 0,
        start_time || '09:00', end_time || '17:00', max_bookings_per_slot || 1);
  res.json({ id });
});

app.put('/api/slot-configs/:id', auth, (req, res) => {
  const { name, slot_length, buffer_min, start_time, end_time, max_bookings_per_slot } = req.body;
  db.prepare(
    'UPDATE slot_configs SET name=?,slot_length=?,buffer_min=?,start_time=?,end_time=?,max_bookings_per_slot=? WHERE id=?'
  ).run(name, slot_length, buffer_min, start_time, end_time, max_bookings_per_slot, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/slot-configs/:id', auth, (req, res) => {
  db.prepare('DELETE FROM slot_configs WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});


// ══════════════════════════════════════════════════════════════
//  SECTION F – STAFF MANAGEMENT
// ══════════════════════════════════════════════════════════════

// List staff
app.get('/api/pages/:pageId/staff', auth, (req, res) => {
  const staff = db.prepare('SELECT * FROM staff_members WHERE page_id=? ORDER BY sort_order').all(req.params.pageId);
  // Attach services and schedule for each
  const result = staff.map(s => ({
    ...s,
    services: db.prepare('SELECT s.* FROM services s JOIN staff_services ss ON s.id=ss.service_id WHERE ss.staff_id=?').all(s.id),
    schedule: db.prepare('SELECT * FROM staff_schedules WHERE staff_id=?').all(s.id)
  }));
  res.json(result);
});

// Create staff member
app.post('/api/pages/:pageId/staff', auth, (req, res) => {
  const { name, email, phone, role, color, bio, avatar_url, sort_order } = req.body;
  const id = uuidv4();
  db.prepare(
    'INSERT INTO staff_members (id,page_id,name,email,phone,role,color,bio,avatar_url,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?)'
  ).run(id, req.params.pageId, name, email, phone, role || 'staff', color || '#3b82f6', bio || '', avatar_url || '', sort_order || 0);
  _logAudit(req.admin.id, 'staff_create', `Created staff "${name}" (${id})`);
  res.json({ id });
});

app.put('/api/staff/:id', auth, (req, res) => {
  const { name, email, phone, role, color, bio, avatar_url, active, sort_order } = req.body;
  db.prepare(
    'UPDATE staff_members SET name=?,email=?,phone=?,role=?,color=?,bio=?,avatar_url=?,active=?,sort_order=? WHERE id=?'
  ).run(name, email, phone, role, color, bio, avatar_url, active ? 1 : 0, sort_order, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/staff/:id', auth, (req, res) => {
  db.prepare('DELETE FROM staff_members WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Staff services
app.get('/api/staff/:staffId/services', auth, (req, res) => {
  res.json(db.prepare('SELECT s.* FROM services s JOIN staff_services ss ON s.id=ss.service_id WHERE ss.staff_id=?').all(req.params.staffId));
});

app.post('/api/staff/:staffId/services', auth, (req, res) => {
  const { service_id } = req.body;
  const id = uuidv4();
  db.prepare('INSERT OR IGNORE INTO staff_services (id,staff_id,service_id) VALUES (?,?,?)')
    .run(id, req.params.staffId, service_id);
  res.json({ id });
});

app.delete('/api/staff/:staffId/services/:serviceId', auth, (req, res) => {
  db.prepare('DELETE FROM staff_services WHERE staff_id=? AND service_id=?').run(req.params.staffId, req.params.serviceId);
  res.json({ message: 'Removed' });
});

// Staff schedules
app.get('/api/staff/:staffId/schedules', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM staff_schedules WHERE staff_id=?').all(req.params.staffId));
});

app.post('/api/staff/:staffId/schedules', auth, (req, res) => {
  const { day_of_week, start_time, end_time, break_start, break_end } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO staff_schedules (id,staff_id,day_of_week,start_time,end_time,break_start,break_end) VALUES (?,?,?,?,?,?,?)')
    .run(id, req.params.staffId, day_of_week, start_time, end_time, break_start || null, break_end || null);
  res.json({ id });
});

app.put('/api/schedules/:id', auth, (req, res) => {
  const { day_of_week, start_time, end_time, break_start, break_end } = req.body;
  db.prepare('UPDATE staff_schedules SET day_of_week=?,start_time=?,end_time=?,break_start=?,break_end=? WHERE id=?')
    .run(day_of_week, start_time, end_time, break_start || null, break_end || null, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/schedules/:id', auth, (req, res) => {
  db.prepare('DELETE FROM staff_schedules WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});


// ══════════════════════════════════════════════════════════════
//  SECTION G – WAITLIST
// ══════════════════════════════════════════════════════════════

// PUBLIC: Join waitlist
app.post('/api/pages/:pageId/waitlist', (req, res) => {
  const { visitor_name, visitor_email, visitor_phone, service_id, preferred_date, preferred_time, preferred_staff, note } = req.body;
  const id = uuidv4();
  db.prepare(
    'INSERT INTO waitlist (id,page_id,service_id,visitor_name,visitor_email,visitor_phone,preferred_date,preferred_time,preferred_staff,note) VALUES (?,?,?,?,?,?,?,?,?,?)'
  ).run(id, req.params.pageId, service_id, visitor_name, visitor_email, visitor_phone,
        preferred_date || null, preferred_time || null, preferred_staff || null, note || '');
  res.json({ id, message: 'Added to waitlist' });
});

// ADMIN: List waitlist entries
app.get('/api/pages/:pageId/waitlist', auth, (req, res) => {
  const { status } = req.query;
  let sql = 'SELECT wl.*, s.name as service_name, sm.name as staff_name FROM waitlist wl LEFT JOIN services s ON wl.service_id=s.id LEFT JOIN staff_members sm ON wl.preferred_staff=sm.id WHERE wl.page_id=?';
  const params = [req.params.pageId];
  if (status) { sql += ' AND wl.status=?'; params.push(status); }
  sql += ' ORDER BY wl.created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

// ADMIN: Notify waitlist entry (spot opened)
app.post('/api/waitlist/:id/notify', auth, async (req, res) => {
  const entry = db.prepare('SELECT * FROM waitlist WHERE id=?').get(req.params.id);
  if (!entry) return res.status(404).json({ error: 'Not found' });

  try {
    await sendEmail({
      to: entry.visitor_email,
      subject: 'A spot just opened up!',
      html: `<p>Hi ${entry.visitor_name},</p>
             <p>A spot just opened up for <strong>${entry.preferred_date} at ${entry.preferred_time}</strong>.</p>
             <p>Book now before it's gone!</p>`
    });
    db.prepare('UPDATE waitlist SET notified_at=datetime(\'now\') WHERE id=?').run(req.params.id);
    _logAudit(req.admin.id, 'waitlist_notify', `Notified waitlist entry ${req.params.id}`);
  } catch (e) {
    return res.status(500).json({ error: 'Notification failed', detail: e.message });
  }
  res.json({ message: 'Notified' });
});

// ADMIN: Convert waitlist entry to confirmed booking
app.post('/api/waitlist/:id/convert', auth, async (req, res) => {
  const { date, time_slot, service_id, staff_id } = req.body;
  const entry = db.prepare('SELECT * FROM waitlist WHERE id=?').get(req.params.id);
  if (!entry) return res.status(404).json({ error: 'Not found' });

  if (!isSlotAvailable(entry.page_id, date, time_slot, 30, null)) {
    return res.status(409).json({ error: 'Slot no longer available' });
  }

  const service = db.prepare('SELECT * FROM services WHERE id=?').get(service_id || entry.service_id);
  const meetLink = await createMeetLink(`${entry.visitor_name} – Waitlist Booking`);
  const bid = uuidv4();

  db.prepare(
    'INSERT INTO bookings (id,page_id,service_id,visitor_name,visitor_email,visitor_phone,date,time_slot,duration_min,notes,meet_link,staff_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'
  ).run(bid, entry.page_id, service_id || entry.service_id, entry.visitor_name, entry.visitor_email,
        entry.visitor_phone, date, time_slot, service?.duration_min || 30, entry.note || '', meetLink, staff_id || null);

  db.prepare('UPDATE waitlist SET status=\'converted\',converted_to=? WHERE id=?').run(bid, req.params.id);

  broadcast({ type: 'booking_new', data: { id: bid, visitor_name: entry.visitor_name, date, time_slot } }, entry.page_id);
  _logAudit(req.admin.id, 'waitlist_convert', `Converted waitlist entry to booking ${bid}`);
  res.json({ booking_id: bid, message: 'Converted to booking' });
});

// ADMIN: Close waitlist entry without booking
app.put('/api/waitlist/:id/close', auth, (req, res) => {
  db.prepare('UPDATE waitlist SET status=\'closed\' WHERE id=?').run(req.params.id);
  res.json({ message: 'Closed' });
});


// ══════════════════════════════════════════════════════════════
//  SECTION H – BOOKING MODIFICATIONS
// ══════════════════════════════════════════════════════════════

function recordModification(bookingId, adminId, action, oldValue, newValue, reason) {
  try {
    db.prepare(
      'INSERT INTO booking_modifications (id,booking_id,admin_id,action,old_value,new_value,reason,ip_address) VALUES (?,?,?,?,?,?,?,?)'
    ).run(uuidv4(), bookingId, adminId, action, oldValue || '', newValue || '', reason || '', req?.ip || '');
  } catch (_) {}
}

// Reschedule
app.post('/api/bookings/:id/reschedule', auth, async (req, res) => {
  const { new_date, new_time_slot, reason } = req.body;
  const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  if (!isSlotAvailable(booking.page_id, new_date, new_time_slot, booking.duration_min, booking.id)) {
    return res.status(409).json({ error: 'Requested slot is not available' });
  }

  const oldDate = booking.date, oldTime = booking.time_slot;
  db.prepare('UPDATE bookings SET date=?,time_slot=?,status=\'rescheduled\' WHERE id=?')
    .run(new_date, new_time_slot, req.params.id);

  recordModification(req.params.id, req.admin.id, 'reschedule',
    `${oldDate} ${oldTime}`, `${new_date} ${new_time_slot}`, reason);

  try {
    const tz = getPageTimezone(booking.page_id);
    await sendEmail({
      to: booking.visitor_email,
      subject: 'Your booking has been rescheduled',
      html: `<p>Hi ${booking.visitor_name},</p>
             <p>Your booking has been rescheduled from <strong>${formatForDisplay(oldDate+'T'+oldTime, tz)}</strong> to
             <strong>${formatForDisplay(new_date+'T'+new_time_slot, tz)}</strong>.</p>`
    });
  } catch (e) { console.error('Reschedule email error:', e.message); }

  broadcast({ type: 'booking_update', data: { id: req.params.id, action: 'reschedule', date: new_date, time_slot: new_time_slot } }, booking.page_id);
  _logAudit(req.admin.id, 'booking_reschedule', `Rescheduled booking ${req.params.id} to ${new_date} ${new_time_slot}`);
  res.json({ message: 'Rescheduled' });
});

// Cancel with reason
app.post('/api/bookings/:id/cancel', auth, async (req, res) => {
  const { reason } = req.body;
  const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  db.prepare("UPDATE bookings SET status='cancelled',notes=? WHERE id=?").run(
    (booking.notes ? booking.notes + ' | ' : '') + 'Cancel reason: ' + (reason || 'No reason provided'),
    req.params.id
  );

  recordModification(req.params.id, req.admin.id, 'cancel', booking.status, 'cancelled', reason);

  try {
    const tz = getPageTimezone(booking.page_id);
    await sendEmail({
      to: booking.visitor_email,
      subject: 'Booking Cancelled',
      html: `<p>Hi ${booking.visitor_name},</p>
             <p>Your booking for <strong>${formatForDisplay(booking.date+'T'+booking.time_slot, tz)}</strong> has been cancelled.</p>
             ${reason ? `<p>Reason: ${reason}</p>` : ''}`
    });
  } catch (e) { console.error('Cancel email error:', e.message); }

  // Check if anyone on the waitlist can fill this slot
  const waitlistMatch = db.prepare(
    "SELECT * FROM waitlist WHERE page_id=? AND status='waiting' AND (preferred_date=? OR preferred_date IS NULL) ORDER BY created_at ASC LIMIT 1"
  ).get(booking.page_id, booking.date);

  broadcast({ type: 'booking_update', data: { id: req.params.id, action: 'cancel' } }, booking.page_id);
  _logAudit(req.admin.id, 'booking_cancel', `Cancelled booking ${req.params.id}. Reason: ${reason || 'none'}`);
  res.json({ message: 'Cancelled', waitlist_notified: waitlistMatch ? waitlistMatch.id : null });
});

// Transfer to another person
app.post('/api/bookings/:id/transfer', auth, async (req, res) => {
  const { new_visitor_name, new_visitor_email, new_visitor_phone, reason } = req.body;
  const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const oldName = booking.visitor_name;
  const oldEmail = booking.visitor_email;

  db.prepare('UPDATE bookings SET visitor_name=?,visitor_email=?,visitor_phone=?,notes=? WHERE id=?')
    .run(new_visitor_name, new_visitor_email, new_visitor_phone || '',
         (booking.notes ? booking.notes + ' | ' : '') + 'Transferred from ' + oldName + ' (' + oldEmail + ')' + (reason ? '. Reason: ' + reason : ''),
         req.params.id);

  recordModification(req.params.id, req.admin.id, 'transfer',
    `${oldName} (${oldEmail})`, `${new_visitor_name} (${new_visitor_email})`, reason);

  // Notify both old and new
  try {
    const tz = getPageTimezone(booking.page_id);
    await sendEmail({
      to: oldEmail,
      subject: 'Your booking has been transferred',
      html: `<p>Hi ${oldName},</p><p>Your booking for ${formatForDisplay(booking.date+'T'+booking.time_slot, tz)} has been transferred to ${new_visitor_name}.</p>`
    });
    await sendEmail({
      to: new_visitor_email,
      subject: 'A booking has been transferred to you',
      html: `<p>Hi ${new_visitor_name},</p><p>A booking for <strong>${formatForDisplay(booking.date+'T'+booking.time_slot, tz)}</strong> has been transferred to you.</p><p>See you there!</p>`
    });
  } catch (e) { console.error('Transfer email error:', e.message); }

  broadcast({ type: 'booking_update', data: { id: req.params.id, action: 'transfer' } }, booking.page_id);
  _logAudit(req.admin.id, 'booking_transfer', `Transferred booking ${req.params.id} to ${new_visitor_name}`);
  res.json({ message: 'Transferred' });
});


// ══════════════════════════════════════════════════════════════
//  SECTION I – PAGE BOOKING SETTINGS (buffer, timezone, etc.)
// ══════════════════════════════════════════════════════════════

app.get('/api/pages/:pageId/booking-settings', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM page_booking_settings WHERE page_id=? LIMIT 1').get(req.params.pageId);
  res.json(row || {
    page_id: req.params.pageId,
    buffer_min: 0,
    timezone: 'UTC',
    allow_transfer: 0,
    allow_reschedule: 1,
    allow_cancel: 1,
    min_advance_hrs: 2,
    max_advance_days: 60
  });
});

app.put('/api/pages/:pageId/booking-settings', auth, (req, res) => {
  const { buffer_min, timezone, allow_transfer, allow_reschedule, allow_cancel, min_advance_hrs, max_advance_days } = req.body;
  const existing = db.prepare('SELECT id FROM page_booking_settings WHERE page_id=? LIMIT 1').get(req.params.pageId);

  if (existing) {
    db.prepare(
      'UPDATE page_booking_settings SET buffer_min=?,timezone=?,allow_transfer=?,allow_reschedule=?,allow_cancel=?,min_advance_hrs=?,max_advance_days=? WHERE page_id=?'
    ).run(buffer_min || 0, timezone || 'UTC', allow_transfer ? 1 : 0, allow_reschedule ? 1 : 0, allow_cancel ? 1 : 0,
         min_advance_hrs || 2, max_advance_days || 60, req.params.pageId);
  } else {
    db.prepare(
      'INSERT INTO page_booking_settings (id,page_id,buffer_min,timezone,allow_transfer,allow_reschedule,allow_cancel,min_advance_hrs,max_advance_days) VALUES (?,?,?,?,?,?,?,?,?)'
    ).run(uuidv4(), req.params.pageId, buffer_min || 0, timezone || 'UTC', allow_transfer ? 1 : 0,
          allow_reschedule ? 1 : 0, allow_cancel ? 1 : 0, min_advance_hrs || 2, max_advance_days || 60);
  }
  _logAudit(req.admin.id, 'booking_settings_update', `Updated booking settings for page ${req.params.pageId}`);
  res.json({ message: 'Settings saved' });
});


// ══════════════════════════════════════════════════════════════
//  SECTION J – .ics DOWNLOAD FOR CONFIRMED BOOKINGS
// ══════════════════════════════════════════════════════════════

app.get('/api/bookings/:id/ics', (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const page = db.prepare('SELECT title FROM pages WHERE id=?').get(booking.page_id);
  const ics  = generateICS(booking, page?.title || 'BookMe');
  res.setHeader('Content-Type', 'text/calendar;charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="booking-${booking.id}.ics"`);
  res.send(ics);
});


// ══════════════════════════════════════════════════════════════
//  SECTION K – ENHANCED BOOKING CREATION WITH BUFFER + TIMEZONE
// ══════════════════════════════════════════════════════════════

// Override the existing public booking creation to enforce buffer
const _origPost = app._router?.stack?.find(l => l.route?.path === '/api/pages/:pageId/bookings' && l.route.methods.post);
// We cannot easily replace the existing route, so we add a middleware-style
// pre-check by wrapping isSlotAvailable call inside the original handler is
// not feasible without re-binding. Instead, the enhanced-availability
// endpoint already enforces buffer. For write-path protection, the
// isSlotAvailable function is used by reschedule/convert and the original
// booking POST should be migrated manually to call isSlotAvailable after
// the first line:
//
//   if (!isSlotAvailable(req.params.pageId, date, time_slot, service?.duration_min || 30, null)) {
//     return res.status(409).json({ error: 'This time slot is no longer available' });
//   }
//
// Insert this check in the POST /api/pages/:pageId/bookings handler after
// the service is fetched and before the INSERT.


// ══════════════════════════════════════════════════════════════
//  SECTION L – SEED DEFAULT PAGE BOOKING SETTINGS
// ══════════════════════════════════════════════════════════════

(function seedBookingSettings() {
  try {
    const pages = db.prepare('SELECT id FROM pages').all();
    for (const p of pages) {
      const exists = db.prepare('SELECT id FROM page_booking_settings WHERE page_id=? LIMIT 1').get(p.id);
      if (!exists) {
        db.prepare('INSERT INTO page_booking_settings (id,page_id) VALUES (?,?)').run(uuidv4(), p.id);
      }
    }
  } catch (e) { console.error('[Patch] seedBookingSettings error:', e.message); }
})();


// ══════════════════════════════════════════════════════════════
//  SECTION M – WEBSOCKET EVENTS FOR STAFF & WAITLIST
// ══════════════════════════════════════════════════════════════

wss.on('connection', (ws, req) => {
  ws.isAlive = true;
  ws.on('pong', () => ws.isAlive = true);

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    switch (msg.type) {
      // Reuse existing handlers from server.js (auth, chat_message, typing, booking_update)
      // Add new WS event types here:

      case 'staff_update': {
        broadcast({ type: 'staff_update', data: msg.data }, msg.pageId);
        break;
      }
      case 'waitlist_update': {
        broadcast({ type: 'waitlist_update', data: msg.data }, msg.pageId);
        break;
      }
      case 'booking_modification': {
        broadcast({ type: 'booking_modification', data: msg.data }, msg.pageId);
        break;
      }
      default: break;
    }
  });

  ws.on('close', () => { wsClients.delete(ws); });
});


// ══════════════════════════════════════════════════════════════
//  SECTION N – PATCH COMPLETE LOG
// ══════════════════════════════════════════════════════════════

console.log('[Patch] Booking enhancements loaded successfully');
