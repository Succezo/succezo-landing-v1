// ============================================================
//  BOOKME BACKEND – Calendar & Scheduling Patch
//  Append this file to server.js BEFORE server.listen()
//  (included in the patches auto-loader at the bottom of server.js)
//
//  Features:
//    1.  Staff availability overrides
//    2.  Staff time-off requests (approval workflow)
//    3.  Recurring schedule templates
//    4.  iCal feed generation (page + per-staff)
//    5.  Google Calendar OAuth2 integration
//    6.  Outlook / Office 365 integration
//    7.  Calendar view API (events, staff schedule, slots)
//    8.  Team scheduling overview
//    9.  Enhanced booking reminders (email / sms / whatsapp / push)
//   10.  Recurring event engine (cron-like template → bookings)
//   11.  Holidays table
// ============================================================

// ── Helper: make sure `_logAudit` always resolves ────────────
const _logAudit = typeof logAudit === 'function'
  ? logAudit
  : (adminId, action, details) => {
      try {
        db.prepare('INSERT INTO audit_log (id,admin_id,action,details,ip_address) VALUES (?,?,?,?,?)')
          .run(uuidv4(), adminId || 'system', action, details || '', '');
      } catch (_) {}
    };

// ── Helper: resolve page title for notifications ──────────────
function getPageTitle(pageId) {
  try {
    const p = db.prepare('SELECT title FROM pages WHERE id=? LIMIT 1').get(pageId);
    return p?.title || 'BookMe';
  } catch (_) { return 'BookMe'; }
}

// ── Helper: get booking details for notifications ─────────────
function getBookingDetails(bookingId) {
  try {
    return db.prepare('SELECT * FROM bookings WHERE id=? LIMIT 1').get(bookingId);
  } catch (_) { return null; }
}

// ══════════════════════════════════════════════════════════════
//  SECTION A – NEW TABLE SCHEMAS
// ══════════════════════════════════════════════════════════════

const CALENDAR_SCHEMA = `
  -- ── Staff Availability Overrides ─────────────────────────
  CREATE TABLE IF NOT EXISTS staff_availability_overrides (
    id           TEXT PRIMARY KEY,
    staff_id     TEXT NOT NULL,
    date         TEXT NOT NULL,
    is_available INTEGER DEFAULT 1,
    time_start   TEXT,
    time_end     TEXT,
    reason       TEXT,
    created_at   TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (staff_id) REFERENCES staff_members(id) ON DELETE CASCADE
  );

  -- ── Staff Time-Off Requests ───────────────────────────────
  CREATE TABLE IF NOT EXISTS staff_time_off (
    id             TEXT PRIMARY KEY,
    staff_id       TEXT NOT NULL,
    start_datetime TEXT NOT NULL,
    end_datetime   TEXT NOT NULL,
    reason         TEXT,
    status         TEXT DEFAULT 'pending' CHECK(status IN ('pending','approved','declined')),
    reviewed_by    TEXT,
    reviewed_at    TEXT,
    created_at     TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (staff_id) REFERENCES staff_members(id) ON DELETE CASCADE
  );

  -- ── Schedule Templates ────────────────────────────────────
  CREATE TABLE IF NOT EXISTS schedule_templates (
    id                   TEXT PRIMARY KEY,
    page_id              TEXT NOT NULL,
    name                 TEXT NOT NULL,
    service_ids          TEXT DEFAULT '[]',
    staff_ids            TEXT DEFAULT '[]',
    frequency            TEXT NOT NULL DEFAULT 'weekly'
                         CHECK(frequency IN ('daily','weekly','biweekly','monthly','custom')),
    interval_number      INTEGER DEFAULT 1,
    days_of_week         TEXT DEFAULT '[0,1,2,3,4]',
    start_time           TEXT NOT NULL,
    end_time             TEXT NOT NULL,
    break_start          TEXT,
    break_end            TEXT,
    slot_duration_min    INTEGER DEFAULT 30,
    buffer_min           INTEGER DEFAULT 0,
    max_bookings_per_slot INTEGER DEFAULT 1,
    valid_from           TEXT NOT NULL,
    valid_until          TEXT,
    active               INTEGER DEFAULT 1,
    created_at           TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Calendar Integrations (Google / Outlook / iCal) ───────
  CREATE TABLE IF NOT EXISTS calendar_integrations (
    id           TEXT PRIMARY KEY,
    page_id      TEXT NOT NULL,
    provider     TEXT NOT NULL CHECK(provider IN ('google','outlook','ical')),
    access_token TEXT,
    refresh_token TEXT,
    calendar_id  TEXT,
    expires_at   TEXT,
    settings     TEXT DEFAULT '{}',
    created_at   TEXT DEFAULT (datetime('now')),
    updated_at   TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Booking Reminders ─────────────────────────────────────
  CREATE TABLE IF NOT EXISTS booking_reminders (
    id             TEXT PRIMARY KEY,
    booking_id     TEXT NOT NULL,
    page_id        TEXT NOT NULL,
    type           TEXT NOT NULL CHECK(type IN ('email','sms','whatsapp','push')),
    timing         TEXT NOT NULL CHECK(timing IN ('1h_before','24h_before','1week_before')),
    scheduled_at   TEXT NOT NULL,
    sent_at        TEXT,
    status         TEXT DEFAULT 'pending' CHECK(status IN ('pending','sent','failed','cancelled')),
    payload        TEXT DEFAULT '{}',
    created_at     TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Holidays ──────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS holidays (
    id             TEXT PRIMARY KEY,
    page_id        TEXT NOT NULL,
    name           TEXT NOT NULL,
    date           TEXT NOT NULL,
    recurring_yearly INTEGER DEFAULT 1,
    created_at     TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Recurring Booking Instances (generated from templates) ─
  CREATE TABLE IF NOT EXISTS recurring_booking_instances (
    id               TEXT PRIMARY KEY,
    template_id      TEXT NOT NULL,
    parent_booking_id TEXT,
    date             TEXT NOT NULL,
    time_slot        TEXT NOT NULL,
    status           TEXT DEFAULT 'active' CHECK(status IN ('active','cancelled','skipped')),
    skip_reason      TEXT,
    created_at       TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (template_id) REFERENCES schedule_templates(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_booking_id) REFERENCES bookings(id) ON DELETE SET NULL
  );

  -- Useful indexes
  CREATE INDEX IF NOT EXISTS idx_bookings_page_date ON bookings(page_id, date);
  CREATE INDEX IF NOT EXISTS idx_staff_overrides ON staff_availability_overrides(staff_id, date);
  CREATE INDEX IF NOT EXISTS idx_time_off_staff ON staff_time_off(staff_id, status);
  CREATE INDEX IF NOT EXISTS idx_reminders_booking ON booking_reminders(booking_id, status);
  CREATE INDEX IF NOT EXISTS idx_holidays_page_date ON holidays(page_id, date);
`;

try {
  db.exec(CALENDAR_SCHEMA);
} catch (e) {
  console.error('[Calendar] Schema migration error:', e.message);
}


// ══════════════════════════════════════════════════════════════
//  SECTION B – SHARED CALENDAR HELPERS
// ══════════════════════════════════════════════════════════════

// ── UTC-safe ICS formatter ────────────────────────────────────
function icsEscape(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

function icsTimestamp(date) {
  return new Date(date).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function generateICS({ type, booking, staff, services, pageTitle, followUps }) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BookMe//Booking//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'X-WR-CALNAME:' + icsEscape(pageTitle || 'BookMe'),
    'X-WR-TIMEZONE:UTC'
  ];

  if (type === 'VEVENT' && booking) {
    const start = new Date(`${booking.date}T${booking.time_slot}:00`);
    const end   = new Date(start.getTime() + (booking.duration_min || 30) * 60000);
    const svc   = services?.find(s => s.id === booking.service_id);

    lines.push('BEGIN:VEVENT');
    lines.push(`DTSTAMP:${icsTimestamp(new Date())}`);
    lines.push(`DTSTART:${icsTimestamp(start.toISOString())}`);
    lines.push(`DTEND:${icsTimestamp(end.toISOString())}`);
    lines.push(`UID:${booking.id}@bookme`);
    lines.push(`SUMMARY:${icsEscape((svc?.name || 'Booking') + ' – ' + (booking.visitor_name || ''))}`);
    lines.push(`DESCRIPTION:${icsEscape([
        `Booking confirmed for ${booking.visitor_name}`,
        booking.notes ? `Notes: ${booking.notes}` : '',
        booking.meet_link ? `Join: ${booking.meet_link}` : ''
      ].filter(Boolean).join('\n'))}`);
    if (booking.meet_link) lines.push(`URL:${icsEscape(booking.meet_link)}`);
    lines.push(`STATUS:${booking.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'}`);
    lines.push('END:VEVENT');
  }

  if (staff) {
    const name = staff.name || 'Staff';
    lines.push('BEGIN:VEVENT');
    lines.push(`DTSTAMP:${icsTimestamp(new Date())}`);
    lines.push(`DTSTART;VALUE=DATE:${booking?.date?.replace(/-/g, '') || ''}`);
    lines.push(`DTEND;VALUE=DATE:${booking?.date?.replace(/-/g, '') || ''}`);
    lines.push(`UID:staff-${staff.id}@bookme`);
    lines.push(`SUMMARY:${icsEscape(name + ' – Schedule')}`);
    lines.push('END:VEVENT');
  }

  // VTODO for follow-up items
  if (followUps && followUps.length > 0) {
    followUps.forEach(fu => {
      if (fu.due) {
        lines.push('BEGIN:VTODO');
        lines.push(`DTSTAMP:${icsTimestamp(new Date())}`);
        lines.push(`DUE;VALUE=DATE:${fu.due.replace(/-/g, '')}`);
        lines.push(`UID:todo-${fu.id || uuidv4()}@bookme`);
        lines.push(`SUMMARY:${icsEscape(fu.title || 'Follow-up')}`);
        lines.push(`DESCRIPTION:${icsEscape(fu.description || '')}`);
        lines.push(`STATUS:${fu.status === 'done' ? 'COMPLETED' : 'NEEDS-ACTION'}`);
        lines.push('END:VTODO');
      }
    });
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

// ── Check if a date/time is blocked by holidays ──────────────
function isHoliday(pageId, date) {
  try {
    const dateObj = new Date(date);
    const dateStr = dateObj.toISOString().split('T')[0];
    const rows = db.prepare('SELECT * FROM holidays WHERE page_id=? AND date=?').all(pageId, dateStr);
    if (rows.length > 0) return rows;
    // Check recurring yearly
    const monthDay = dateObj.toISOString().slice(5); // MM-DD
    const yrRows = db.prepare('SELECT * FROM holidays WHERE page_id=? AND recurring_yearly=1').all(pageId);
    return yrRows.filter(h => h.date.slice(5) === monthDay);
  } catch (_) { return []; }
}

function isStaffOnTimeOff(staffId, start, end) {
  try {
    const s = new Date(start).toISOString();
    const e = new Date(end).toISOString();
    return db.prepare(
      `SELECT * FROM staff_time_off WHERE staff_id=? AND status='approved'
       AND start_datetime < ? AND end_datetime > ?`
    ).all(staffId, e, s);
  } catch (_) { return []; }
}

// ── Slot generator ────────────────────────────────────────────
function generateSlots(pageId, date, staffId, serviceId) {
  const settings = db.prepare('SELECT * FROM page_booking_settings WHERE page_id=? LIMIT 1').get(pageId);
  const bufferMin = settings?.buffer_min || 0;

  // Check holidays
  if (isHoliday(pageId, date).length > 0) return [];

  // Determine service duration
  let svc = null;
  if (serviceId) svc = db.prepare('SELECT * FROM services WHERE id=?').get(serviceId);
  if (!svc) svc = db.prepare('SELECT * FROM services WHERE page_id=? AND active=1 LIMIT 1').get(pageId);
  const dur = svc?.duration_min || 30;

  // Determine staff or page-level availability
  let scheduleRows = [];
  if (staffId) {
    // Staff-specific: check overrides first
    const override = db.prepare(
      'SELECT * FROM staff_availability_overrides WHERE staff_id=? AND date=? LIMIT 1'
    ).get(staffId, date);
    if (override && !override.is_available) return []; // Staff not available
    if (override && override.time_start) {
      scheduleRows.push({ start_time: override.time_start, end_time: override.time_end });
    } else {
      scheduleRows = db.prepare(
        'SELECT * FROM staff_schedules WHERE staff_id=? ORDER BY start_time'
      ).all(staffId);
    }
    // Check staff time-off
    const dayStart = `${date}T00:00:00`;
    const dayEnd   = `${date}T23:59:59`;
    const toff = isStaffOnTimeOff(staffId, dayStart, dayEnd);
    if (toff.length > 0) return [];
  } else {
    // Page-level availability
    const dow = new Date(date).getDay();
    scheduleRows = db.prepare(
      'SELECT * FROM availability WHERE page_id=? AND day_of_week=? ORDER BY start_time'
    ).all(pageId, dow);
  }

  if (scheduleRows.length === 0) return [];

  // Existing bookings
  const existing = db.prepare(
    'SELECT time_slot, duration_min FROM bookings WHERE page_id=? AND date=? AND status NOT IN (\'cancelled\')'
      + (staffId ? ' AND service_id IN (SELECT service_id FROM staff_services WHERE staff_id=?)' : '')
    , staffId ? [pageId, date, staffId] : [pageId, date]
  ).all();

  const slots = [];
  scheduleRows.forEach(sr => {
    let [sh, sm] = sr.start_time.split(':').map(Number);
    const [eh, em] = sr.end_time.split(':').map(Number);
    let cursor = sh * 60 + sm;
    const endMin = eh * 60 + em;

    // Skip break if configured
    const breakStart = sr.break_start ? sr.break_start.split(':').map(Number).reduce((a,b)=>a*60+b) : null;
    const breakEnd   = sr.break_end   ? sr.break_end.split(':').map(Number).reduce((a,b)=>a*60+b) : null;

    while (cursor + dur + bufferMin <= endMin) {
      // Skip break window
      if (breakStart !== null && cursor >= breakStart && cursor < breakEnd) {
        cursor = breakEnd;
        continue;
      }
      const timeStr = String(Math.floor(cursor / 60)).padStart(2, '0') + ':' + String(cursor % 60).padStart(2, '0');
      const slotStartMin = cursor;
      const slotEndMin   = cursor + dur;
      let available = true;
      for (const b of existing) {
        const [bh, bm] = b.time_slot.split(':').map(Number);
        const bStart = bh * 60 + bm;
        const bEnd   = bStart + (b.duration_min || 30);
        if (slotStartMin < bEnd + bufferMin && slotEndMin + bufferMin > bStart) { available = false; break; }
      }
      if (available) slots.push(timeStr);
      cursor += dur;
    }
  });

  return [...new Set(slots)];
}


// ══════════════════════════════════════════════════════════════
//  SECTION C – STAFF AVAILABILITY OVERRIDES
// ══════════════════════════════════════════════════════════════

// GET /api/staff/:staffId/overrides
app.get('/api/staff/:staffId/overrides', auth, (req, res) => {
  try {
    const staff = db.prepare('SELECT * FROM staff_members WHERE id=?').get(req.params.staffId);
    if (!staff) return res.status(404).json({ error: 'Staff not found' });
    const rows = db.prepare(
      'SELECT * FROM staff_availability_overrides WHERE staff_id=? ORDER BY date DESC'
    ).all(req.params.staffId);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/staff/:staffId/overrides
app.post('/api/staff/:staffId/overrides', auth, (req, res) => {
  try {
    const staff = db.prepare('SELECT * FROM staff_members WHERE id=?').get(req.params.staffId);
    if (!staff) return res.status(404).json({ error: 'Staff not found' });

    const { date, is_available, time_start, time_end, reason } = req.body;
    if (!date) return res.status(400).json({ error: 'date is required' });

    const id = uuidv4();
    db.prepare(
      'INSERT INTO staff_availability_overrides (id,staff_id,date,is_available,time_start,time_end,reason) VALUES (?,?,?,?,?,?,?)'
    ).run(id, req.params.staffId, date, is_available ? 1 : 0, time_start || null, time_end || null, reason || '');

    _logAudit(req.admin.id, 'staff_override_create', `Override for staff ${req.params.staffId} on ${date}`);
    res.json({ id, message: 'Override created' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/staff/:staffId/overrides/:id
app.put('/api/staff/:staffId/overrides/:id', auth, (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM staff_availability_overrides WHERE id=?').get(req.params.id);
    if (!row || row.staff_id !== req.params.staffId)
      return res.status(404).json({ error: 'Override not found' });

    const { date, is_available, time_start, time_end, reason } = req.body;
    db.prepare(
      'UPDATE staff_availability_overrides SET date=?, is_available=?, time_start=?, time_end=?, reason=? WHERE id=?'
    ).run(date || row.date, is_available !== undefined ? (is_available ? 1 : 0) : row.is_available,
          time_start ?? row.time_start, time_end ?? row.time_end, reason ?? row.reason, req.params.id);

    _logAudit(req.admin.id, 'staff_override_update', `Updated override ${req.params.id}`);
    res.json({ message: 'Updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/staff/:staffId/overrides/:id
app.delete('/api/staff/:staffId/overrides/:id', auth, (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM staff_availability_overrides WHERE id=?').get(req.params.id);
    if (!row || row.staff_id !== req.params.staffId)
      return res.status(404).json({ error: 'Override not found' });
    db.prepare('DELETE FROM staff_availability_overrides WHERE id=?').run(req.params.id);
    _logAudit(req.admin.id, 'staff_override_delete', `Deleted override ${req.params.id}`);
    res.json({ message: 'Deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});


// ══════════════════════════════════════════════════════════════
//  SECTION D – STAFF TIME-OFF REQUESTS
// ══════════════════════════════════════════════════════════════

// GET /api/staff/:staffId/time-off
app.get('/api/staff/:staffId/time-off', auth, (req, res) => {
  try {
    const staff = db.prepare('SELECT * FROM staff_members WHERE id=?').get(req.params.staffId);
    if (!staff) return res.status(404).json({ error: 'Staff not found' });
    const rows = db.prepare(
      'SELECT * FROM staff_time_off WHERE staff_id=? ORDER BY created_at DESC'
    ).all(req.params.staffId);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/staff/:staffId/time-off
app.post('/api/staff/:staffId/time-off', auth, (req, res) => {
  try {
    const staff = db.prepare('SELECT * FROM staff_members WHERE id=?').get(req.params.staffId);
    if (!staff) return res.status(404).json({ error: 'Staff not found' });

    const { start_datetime, end_datetime, reason } = req.body;
    if (!start_datetime || !end_datetime)
      return res.status(400).json({ error: 'start_datetime and end_datetime required' });
    if (new Date(end_datetime) <= new Date(start_datetime))
      return res.status(400).json({ error: 'end_datetime must be after start_datetime' });

    const id = uuidv4();
    db.prepare(
      'INSERT INTO staff_time_off (id,staff_id,start_datetime,end_datetime,reason) VALUES (?,?,?,?,?)'
    ).run(id, req.params.staffId, start_datetime, end_datetime, reason || '');

    _logAudit(req.admin.id, 'time_off_create', `Time-off requested for staff ${req.params.staffId}`);
    res.json({ id, message: 'Time-off request submitted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/staff/:staffId/time-off/:id/status
app.put('/api/staff/:staffId/time-off/:id/status', auth, (req, res) => {
  try {
    const { status } = req.body;
    if (!['approved', 'declined'].includes(status))
      return res.status(400).json({ error: 'status must be approved or declined' });

    const row = db.prepare('SELECT * FROM staff_time_off WHERE id=?').get(req.params.id);
    if (!row || row.staff_id !== req.params.staffId)
      return res.status(404).json({ error: 'Time-off request not found' });

    db.prepare(
      'UPDATE staff_time_off SET status=?, reviewed_by=?, reviewed_at=datetime(\'now\') WHERE id=?'
    ).run(status, req.admin.id, req.params.id);

    _logAudit(req.admin.id, 'time_off_' + status, `Time-off ${req.params.id} ${status}`);
    res.json({ message: `Time-off ${status}` });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/staff/:staffId/time-off/:id
app.delete('/api/staff/:staffId/time-off/:id', auth, (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM staff_time_off WHERE id=?').get(req.params.id);
    if (!row || row.staff_id !== req.params.staffId)
      return res.status(404).json({ error: 'Time-off request not found' });
    db.prepare('DELETE FROM staff_time_off WHERE id=?').run(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});


// ══════════════════════════════════════════════════════════════
//  SECTION E – RECURRING SCHEDULE TEMPLATES
// ══════════════════════════════════════════════════════════════

// GET /api/pages/:pageId/schedule-templates
app.get('/api/pages/:pageId/schedule-templates', auth, (req, res) => {
  try {
    const rows = db.prepare(
      'SELECT * FROM schedule_templates WHERE page_id=? ORDER BY created_at DESC'
    ).all(req.params.pageId);
    // Parse JSON fields
    const parsed = rows.map(r => ({
      ...r,
      service_ids: JSON.parse(r.service_ids || '[]'),
      staff_ids: JSON.parse(r.staff_ids || '[]'),
      days_of_week: JSON.parse(r.days_of_week || '[]')
    }));
    res.json(parsed);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/pages/:pageId/schedule-templates/:id
app.get('/api/pages/:pageId/schedule-templates/:id', auth, (req, res) => {
  try {
    const tpl = db.prepare(
      'SELECT * FROM schedule_templates WHERE id=? AND page_id=? LIMIT 1'
    ).get(req.params.id, req.params.pageId);
    if (!tpl) return res.status(404).json({ error: 'Template not found' });
    res.json({
      ...tpl,
      service_ids: JSON.parse(tpl.service_ids || '[]'),
      staff_ids: JSON.parse(tpl.staff_ids || '[]'),
      days_of_week: JSON.parse(tpl.days_of_week || '[]')
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/pages/:pageId/schedule-templates
app.post('/api/pages/:pageId/schedule-templates', auth, (req, res) => {
  try {
    const {
      name, service_ids, staff_ids, frequency, interval_number,
      days_of_week, start_time, end_time, break_start, break_end,
      slot_duration_min, buffer_min, max_bookings_per_slot,
      valid_from, valid_until
    } = req.body;

    if (!name || !start_time || !end_time || !valid_from || !frequency)
      return res.status(400).json({ error: 'name, start_time, end_time, valid_from, and frequency are required' });

    const validFreq = ['daily','weekly','biweekly','monthly','custom'];
    if (!validFreq.includes(frequency))
      return res.status(400).json({ error: `frequency must be one of: ${validFreq.join(', ')}` });

    const id = uuidv4();
    db.prepare(
      `INSERT INTO schedule_templates
       (id,page_id,name,service_ids,staff_ids,frequency,interval_number,days_of_week,
        start_time,end_time,break_start,break_end,slot_duration_min,buffer_min,
        max_bookings_per_slot,valid_from,valid_until)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(
      id, req.params.pageId, name,
      JSON.stringify(service_ids || []),
      JSON.stringify(staff_ids || []),
      frequency,
      interval_number || 1,
      JSON.stringify(days_of_week || (frequency === 'weekly' ? [0,1,2,3,4] : [])),
      start_time, end_time,
      break_start || null, break_end || null,
      slot_duration_min || 30,
      buffer_min || 0,
      max_bookings_per_slot || 1,
      valid_from,
      valid_until || null
    );

    _logAudit(req.admin.id, 'template_create', `Created schedule template "${name}"`);
    res.json({ id, message: 'Template created' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/pages/:pageId/schedule-templates/:id
app.put('/api/pages/:pageId/schedule-templates/:id', auth, (req, res) => {
  try {
    const tpl = db.prepare(
      'SELECT * FROM schedule_templates WHERE id=? AND page_id=? LIMIT 1'
    ).get(req.params.id, req.params.pageId);
    if (!tpl) return res.status(404).json({ error: 'Template not found' });

    const fields = ['name','frequency','interval_number','start_time','end_time',
                    'break_start','break_end','slot_duration_min','buffer_min',
                    'max_bookings_per_slot','valid_from','valid_until','active'];
    const updates = [];
    const params = [];
    fields.forEach(f => {
      if (req.body[f] !== undefined) {
        updates.push(`${f}=?`);
        params.push(req.body[f]);
      }
    });
    if (req.body.service_ids !== undefined) { updates.push('service_ids=?'); params.push(JSON.stringify(req.body.service_ids)); }
    if (req.body.staff_ids !== undefined)   { updates.push('staff_ids=?');   params.push(JSON.stringify(req.body.staff_ids)); }
    if (req.body.days_of_week !== undefined){ updates.push('days_of_week=?');params.push(JSON.stringify(req.body.days_of_week)); }

    if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
    params.push(req.params.id);
    db.prepare(`UPDATE schedule_templates SET ${updates.join(',')} WHERE id=?`).run(...params);

    _logAudit(req.admin.id, 'template_update', `Updated template ${req.params.id}`);
    res.json({ message: 'Template updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/pages/:pageId/schedule-templates/:id
app.delete('/api/pages/:pageId/schedule-templates/:id', auth, (req, res) => {
  try {
    const tpl = db.prepare(
      'SELECT * FROM schedule_templates WHERE id=? AND page_id=? LIMIT 1'
    ).get(req.params.id, req.params.pageId);
    if (!tpl) return res.status(404).json({ error: 'Template not found' });
    db.prepare('DELETE FROM schedule_templates WHERE id=?').run(req.params.id);
    _logAudit(req.admin.id, 'template_delete', `Deleted template ${req.params.id}`);
    res.json({ message: 'Deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});


// ══════════════════════════════════════════════════════════════
//  SECTION F – iCal FEED GENERATION
// ══════════════════════════════════════════════════════════════

// GET /api/pages/:pageId/calendar/ical
app.get('/api/pages/:pageId/calendar/ical', (req, res) => {
  try {
    const pageId = req.params.pageId;
    const page = db.prepare('SELECT title FROM pages WHERE id=?').get(pageId);
    const bookings = db.prepare(
      'SELECT * FROM bookings WHERE page_id=? ORDER BY date, time_slot'
    ).all(pageId);
    const services = db.prepare('SELECT * FROM services WHERE page_id=?').all(pageId);

    // Collect follow-ups: we look for bookings with future dates that have notes
    // (VTODO items – e.g. "follow up with client")
    const followUps = bookings
      .filter(b => b.notes && b.notes.toLowerCase().includes('follow-up'))
      .map(b => ({ id: b.id, title: 'Follow-up: ' + (b.visitor_name || ''), description: b.notes, due: b.date, status: 'needs-action' }));

    const ics = generateICS({
      type: 'page-feed',
      bookings: bookings[0],
      pageTitle: page?.title || 'BookMe',
      services,
      followUps
    });

    res.setHeader('Content-Type', 'text/calendar;charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bookme-${pageId}.ics"`);
    res.send(ics);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/staff/:staffId/calendar/ical
app.get('/api/staff/:staffId/calendar/ical', (req, res) => {
  try {
    const staff = db.prepare(
      'SELECT sm.*, p.title as page_title, p.id as page_id FROM staff_members sm JOIN pages p ON sm.page_id = p.id WHERE sm.id=?'
    ).get(req.params.staffId);
    if (!staff) return res.status(404).json({ error: 'Staff not found' });

    const bookings = db.prepare(
      `SELECT b.* FROM bookings b
       JOIN staff_services ss ON b.service_id = ss.service_id
       WHERE ss.staff_id=? AND b.page_id=? ORDER BY b.date, b.time_slot`
    ).all(req.params.staffId, staff.page_id);
    const services = db.prepare('SELECT * FROM services WHERE page_id=?').all(staff.page_id);

    const followUps = bookings
      .filter(b => b.notes && b.notes.toLowerCase().includes('follow-up'))
      .map(b => ({ id: b.id, title: 'Follow-up: ' + (b.visitor_name || ''), description: b.notes, due: b.date }));

    const ics = generateICS({
      type: 'staff-feed',
      booking: bookings[0],
      staff,
      services,
      followUps
    });

    res.setHeader('Content-Type', 'text/calendar;charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="staff-${req.params.staffId}.ics"`);
    res.send(ics);
  } catch (e) { res.status(500).json({ error: e.message }); }
});


// ══════════════════════════════════════════════════════════════
//  SECTION G – GOOGLE CALENDAR INTEGRATION
// ══════════════════════════════════════════════════════════════

const GOOGLE_CLIENT_ID     = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const GOOGLE_REDIRECT_URI  = process.env.GOOGLE_REDIRECT_URI || '';

// ── Google OAuth state store (in-memory) ──────────────────────
const googleOAuthStates = new Map();

// POST /api/pages/:pageId/google-calendar/authorize
app.post('/api/pages/:pageId/google-calendar/authorize', auth, (req, res) => {
  try {
    const pageId = req.params.pageId;
    if (!GOOGLE_CLIENT_ID || !GOOGLE_REDIRECT_URI)
      return res.status(500).json({ error: 'Google Calendar not configured on server' });

    const state = uuidv4();
    googleOAuthStates.set(state, { pageId, adminId: req.admin.id });

    const scopes = [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events'
    ].join(' ');

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', GOOGLE_CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', GOOGLE_REDIRECT_URI);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', scopes);
    authUrl.searchParams.set('access_type', 'offline');
    authUrl.searchParams.set('prompt', 'consent');
    authUrl.searchParams.set('state', state);

    _logAudit(req.admin.id, 'google_auth_init', `Initiated Google OAuth for page ${pageId}`);
    res.json({ auth_url: authUrl.toString(), state });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/pages/:pageId/google-calendar/callback
app.get('/api/pages/:pageId/google-calendar/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code) return res.status(400).send('Missing authorization code');

    const stored = googleOAuthStates.get(state);
    if (!stored || stored.pageId !== req.params.pageId)
      return res.status(400).send('Invalid or expired state');

    const tokenUrl = 'https://oauth2.googleapis.com/token';
    const resp = await axios.post(tokenUrl, null, {
      params: {
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT_URI,
        grant_type: 'authorization_code'
      }
    });

    const { access_token, refresh_token, expires_in } = resp.data;
    const expiresAt = new Date(Date.now() + (expires_in || 3600) * 1000).toISOString();

    // Upsert integration
    const existing = db.prepare(
      'SELECT id FROM calendar_integrations WHERE page_id=? AND provider=?'
    ).get(req.params.pageId, 'google');

    if (existing) {
      db.prepare(
        'UPDATE calendar_integrations SET access_token=?, refresh_token=?, expires_at=?, updated_at=datetime(\'now\') WHERE id=?'
      ).run(access_token, refresh_token || existing.refresh_token, expiresAt, existing.id);
    } else {
      db.prepare(
        'INSERT INTO calendar_integrations (id,page_id,provider,access_token,refresh_token,calendar_id,expires_at) VALUES (?,?,?,?,?,?,?)'
      ).run(uuidv4(), req.params.pageId, 'google', access_token, refresh_token || '', 'primary', expiresAt);
    }

    googleOAuthStates.delete(state);
    _logAudit(stored.adminId, 'google_auth_complete', `Google Calendar linked for page ${req.params.pageId}`);

    // Redirect to admin panel with success
    res.redirect(`/admin/calendar?connected=google&page=${req.params.pageId}`);
  } catch (e) {
    console.error('[Google] OAuth callback error:', e.message);
    res.redirect(`/admin/calendar?error=google&page=${req.params.pageId}`);
  }
});

// POST /api/pages/:pageId/google-calendar/event
app.post('/api/pages/:pageId/google-calendar/event', auth, async (req, res) => {
  try {
    const { booking_id } = req.body;
    const booking = db.prepare('SELECT * FROM bookings WHERE id=? AND page_id=?').get(booking_id, req.params.pageId);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const integration = db.prepare(
      'SELECT * FROM calendar_integrations WHERE page_id=? AND provider=? LIMIT 1'
    ).get(req.params.pageId, 'google');
    if (!integration) return res.status(400).json({ error: 'Google Calendar not connected' });

    // Refresh token if needed
    let accessToken = integration.access_token;
    if (!integration.expires_at || new Date(integration.expires_at) <= new Date()) {
      if (!integration.refresh_token)
        return res.status(400).json({ error: 'Token expired, re-authorize required' });
      const tokenResp = await axios.post('https://oauth2.googleapis.com/token', null, {
        params: {
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          refresh_token: integration.refresh_token,
          grant_type: 'refresh_token'
        }
      });
      accessToken = tokenResp.data.access_token;
      const newExp = new Date(Date.now() + (tokenResp.data.expires_in || 3600) * 1000).toISOString();
      db.prepare('UPDATE calendar_integrations SET access_token=?, expires_at=? WHERE id=?')
        .run(accessToken, newExp, integration.id);
    }

    // Create event
    const start = new Date(`${booking.date}T${booking.time_slot}:00`);
    const end   = new Date(start.getTime() + (booking.duration_min || 30) * 60000);
    const event = {
      summary: `Booking – ${getPageTitle(req.params.pageId)}`,
      description: `Booking for ${booking.visitor_name}${booking.notes ? '. Notes: ' + booking.notes : ''}${booking.meet_link ? '\nJoin: ' + booking.meet_link : ''}`,
      start: { dateTime: start.toISOString() },
      end:   { dateTime: end.toISOString() },
      status: booking.status === 'cancelled' ? 'cancelled' : 'confirmed'
    };

    const evResp = await axios.post(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(integration.calendar_id || 'primary')}/events`,
      event,
      { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } }
    );

    _logAudit(req.admin.id, 'google_event_create', `Created Google event ${evResp.data.id} for booking ${booking_id}`);
    res.json({ event_id: evResp.data.id, html_link: evResp.data.htmlLink });
  } catch (e) {
    console.error('[Google] Event creation error:', e.message);
    res.status(500).json({ error: e.message });
  }
});

// GET /api/pages/:pageId/google-calendar/status
app.get('/api/pages/:pageId/google-calendar/status', auth, (req, res) => {
  const integration = db.prepare(
    'SELECT id, provider, calendar_id, expires_at, created_at FROM calendar_integrations WHERE page_id=? AND provider=? LIMIT 1'
  ).get(req.params.pageId, 'google');
  res.json({ connected: !!integration, integration });
});


// ══════════════════════════════════════════════════════════════
//  SECTION H – OUTLOOK / OFFICE 365 INTEGRATION
// ══════════════════════════════════════════════════════════════

const OUTLOOK_CLIENT_ID     = process.env.OUTLOOK_CLIENT_ID || '';
const OUTLOOK_CLIENT_SECRET = process.env.OUTLOOK_CLIENT_SECRET || '';
const OUTLOOK_REDIRECT_URI  = process.env.OUTLOOK_REDIRECT_URI || '';
const OUTLOOK_TENANT        = process.env.OUTLOOK_TENANT || 'common';

const outlookOAuthStates = new Map();

// POST /api/pages/:pageId/outlook/authorize
app.post('/api/pages/:pageId/outlook/authorize', auth, (req, res) => {
  try {
    const pageId = req.params.pageId;
    if (!OUTLOOK_CLIENT_ID || !OUTLOOK_REDIRECT_URI)
      return res.status(500).json({ error: 'Outlook integration not configured on server' });

    const state = uuidv4();
    outlookOAuthStates.set(state, { pageId, adminId: req.admin.id });

    const scopes = ['Calendars.ReadWrite', 'offline_access'].join(' ');
    const authUrl = new URL(`https://login.microsoftonline.com/${OUTLOOK_TENANT}/oauth2/v2.0/authorize`);
    authUrl.searchParams.set('client_id', OUTLOOK_CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', OUTLOOK_REDIRECT_URI);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('response_mode', 'query');
    authUrl.searchParams.set('scope', scopes);
    authUrl.searchParams.set('state', state);

    _logAudit(req.admin.id, 'outlook_auth_init', `Initiated Outlook OAuth for page ${pageId}`);
    res.json({ auth_url: authUrl.toString(), state });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/pages/:pageId/outlook/callback
app.get('/api/pages/:pageId/outlook/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code) return res.status(400).send('Missing authorization code');

    const stored = outlookOAuthStates.get(state);
    if (!stored || stored.pageId !== req.params.pageId)
      return res.status(400).send('Invalid or expired state');

    const tokenUrl = `https://login.microsoftonline.com/${OUTLOOK_TENANT}/oauth2/v2.0/token`;
    const resp = await axios.post(tokenUrl,
      `client_id=${encodeURIComponent(OUTLOOK_CLIENT_ID)}&client_secret=${encodeURIComponent(OUTLOOK_CLIENT_SECRET)}&code=${encodeURIComponent(code)}&redirect_uri=${encodeURIComponent(OUTLOOK_REDIRECT_URI)}&grant_type=authorization_code`,
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const { access_token, refresh_token, expires_in } = resp.data;
    const expiresAt = new Date(Date.now() + (expires_in || 3600) * 1000).toISOString();

    const existing = db.prepare(
      'SELECT id FROM calendar_integrations WHERE page_id=? AND provider=?'
    ).get(req.params.pageId, 'outlook');

    if (existing) {
      db.prepare(
        'UPDATE calendar_integrations SET access_token=?, refresh_token=?, expires_at=?, updated_at=datetime(\'now\') WHERE id=?'
      ).run(access_token, refresh_token || existing.refresh_token, expiresAt, existing.id);
    } else {
      db.prepare(
        'INSERT INTO calendar_integrations (id,page_id,provider,access_token,refresh_token,calendar_id,expires_at) VALUES (?,?,?,?,?,?,?)'
      ).run(uuidv4(), req.params.pageId, 'outlook', access_token, refresh_token || '', 'primary', expiresAt);
    }

    outlookOAuthStates.delete(state);
    _logAudit(stored.adminId, 'outlook_auth_complete', `Outlook Calendar linked for page ${req.params.pageId}`);
    res.redirect(`/admin/calendar?connected=outlook&page=${req.params.pageId}`);
  } catch (e) {
    console.error('[Outlook] OAuth callback error:', e.message);
    res.redirect(`/admin/calendar?error=outlook&page=${req.params.pageId}`);
  }
});

// POST /api/pages/:pageId/outlook/event
app.post('/api/pages/:pageId/outlook/event', auth, async (req, res) => {
  try {
    const { booking_id } = req.body;
    const booking = db.prepare('SELECT * FROM bookings WHERE id=? AND page_id=?').get(booking_id, req.params.pageId);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const integration = db.prepare(
      'SELECT * FROM calendar_integrations WHERE page_id=? AND provider=? LIMIT 1'
    ).get(req.params.pageId, 'outlook');
    if (!integration) return res.status(400).json({ error: 'Outlook Calendar not connected' });

    // Refresh token if needed
    let accessToken = integration.access_token;
    if (!integration.expires_at || new Date(integration.expires_at) <= new Date()) {
      if (!integration.refresh_token)
        return res.status(400).json({ error: 'Token expired, re-authorize required' });
      const tokenResp = await axios.post(`https://login.microsoftonline.com/${OUTLOOK_TENANT}/oauth2/v2.0/token`,
        `client_id=${encodeURIComponent(OUTLOOK_CLIENT_ID)}&client_secret=${encodeURIComponent(OUTLOOK_CLIENT_SECRET)}&refresh_token=${encodeURIComponent(integration.refresh_token)}&grant_type=refresh_token`,
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      );
      accessToken = tokenResp.data.access_token;
      const newExp = new Date(Date.now() + (tokenResp.data.expires_in || 3600) * 1000).toISOString();
      db.prepare('UPDATE calendar_integrations SET access_token=?, expires_at=? WHERE id=?')
        .run(accessToken, newExp, integration.id);
    }

    const start = new Date(`${booking.date}T${booking.time_slot}:00`);
    const end   = new Date(start.getTime() + (booking.duration_min || 30) * 60000);
    const event = {
      subject: `Booking – ${getPageTitle(req.params.pageId)}`,
      body: {
        contentType: 'HTML',
        content: `<p>Booking for <strong>${booking.visitor_name}</strong>${booking.notes ? '<br>Notes: ' + booking.notes : ''}${booking.meet_link ? '<br>Join: <a href="' + booking.meet_link + '">' + booking.meet_link + '</a>' : ''}</p>`
      },
      start: { dateTime: start.toISOString() },
      end:   { dateTime: end.toISOString() },
      location: { displayName: 'Online' }
    };

    const evResp = await axios.post(
      `https://graph.microsoft.com/v1.0/me/events`,
      event,
      { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } }
    );

    _logAudit(req.admin.id, 'outlook_event_create', `Created Outlook event ${evResp.data.id} for booking ${booking_id}`);
    res.json({ event_id: evResp.data.id, webLink: evResp.data.webLink });
  } catch (e) {
    console.error('[Outlook] Event creation error:', e.message);
    res.status(500).json({ error: e.message });
  }
});

// GET /api/pages/:pageId/outlook/status
app.get('/api/pages/:pageId/outlook/status', auth, (req, res) => {
  const integration = db.prepare(
    'SELECT id, provider, calendar_id, expires_at, created_at FROM calendar_integrations WHERE page_id=? AND provider=? LIMIT 1'
  ).get(req.params.pageId, 'outlook');
  res.json({ connected: !!integration, integration });
});


// ══════════════════════════════════════════════════════════════
//  SECTION I – CALENDAR VIEW API
// ══════════════════════════════════════════════════════════════

// GET /api/pages/:pageId/calendar/events
app.get('/api/pages/:pageId/calendar/events', auth, (req, res) => {
  try {
    const { from, to, staff_id, service_id, status } = req.query;
    if (!from || !to) return res.status(400).json({ error: 'from and to date parameters required' });

    let sql = 'SELECT * FROM bookings WHERE page_id=? AND date >= ? AND date <= ?';
    const params = [req.params.pageId, from, to];
    if (staff_id) {
      sql += ' AND service_id IN (SELECT service_id FROM staff_services WHERE staff_id=?)';
      params.push(staff_id);
    }
    if (service_id) { sql += ' AND service_id=?'; params.push(service_id); }
    if (status)     { sql += ' AND status=?'; params.push(status); }
    sql += ' ORDER BY date, time_slot';

    const bookings = db.prepare(sql).all(...params);

    // Enrich with service and staff info
    const services = db.prepare('SELECT * FROM services WHERE page_id=?').all(req.params.pageId);
    const serviceMap = Object.fromEntries(services.map(s => [s.id, s]));

    const enriched = bookings.map(b => {
      const svc = serviceMap[b.service_id];
      return {
        ...b,
        service: svc ? { id: svc.id, name: svc.name, duration_min: svc.duration_min } : null
      };
    });

    res.json({ events: enriched, count: enriched.length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/pages/:pageId/calendar/staff/:staffId/schedule
app.get('/api/pages/:pageId/calendar/staff/:staffId/schedule', auth, (req, res) => {
  try {
    const { from, to } = req.query;
    if (!from || !to) return res.status(400).json({ error: 'from and to parameters required' });

    const staff = db.prepare('SELECT * FROM staff_members WHERE id=?').get(req.params.staffId);
    if (!staff || staff.page_id !== req.params.pageId)
      return res.status(404).json({ error: 'Staff not found on this page' });

    // Staff schedule (weekly recurring)
    const staffSchedule = db.prepare(
      'SELECT * FROM staff_schedules WHERE staff_id=? ORDER BY day_of_week, start_time'
    ).all(req.params.staffId);

    // Availability overrides in range
    const overrides = db.prepare(
      'SELECT * FROM staff_availability_overrides WHERE staff_id=? AND date >= ? AND date <= ? ORDER BY date'
    ).all(req.params.staffId, from, to);

    // Time-off in range
    const timeOff = db.prepare(
      `SELECT * FROM staff_time_off WHERE staff_id=? AND
       ((date(start_datetime) >= ? AND date(start_datetime) <= ?) OR
        (date(end_datetime) >= ? AND date(end_datetime) <= ?))
       ORDER BY start_datetime`
    ).all(req.params.staffId, from, to, from, to);

    // Bookings in range
    const bookings = db.prepare(
      `SELECT b.*, s.name as service_name, s.duration_min as service_duration
       FROM bookings b
       JOIN services s ON b.service_id = s.id
       WHERE b.page_id=? AND b.service_id IN (SELECT service_id FROM staff_services WHERE staff_id=?)
         AND b.date >= ? AND b.date <= ?
       ORDER BY b.date, b.time_slot`
    ).all(req.params.pageId, req.params.staffId, from, to);

    // Generate available slots for each date in range
    const slotDates = [];
    const cur = new Date(from);
    while (cur <= new Date(to)) {
      slotDates.push(cur.toISOString().split('T')[0]);
      cur.setDate(cur.getDate() + 1);
    }
    const slotsByDate = {};
    slotDates.forEach(d => {
      slotsByDate[d] = generateSlots(req.params.pageId, d, req.params.staffId, null);
    });

    res.json({
      staff,
      staff_schedule: staffSchedule,
      overrides,
      time_off: timeOff,
      bookings,
      slots_by_date: slotsByDate
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/pages/:pageId/calendar/slots
app.get('/api/pages/:pageId/calendar/slots', (req, res) => {
  try {
    const { date, staff_id, service_id } = req.query;
    if (!date) return res.status(400).json({ error: 'date parameter required' });

    const slots = generateSlots(req.params.pageId, date, staff_id || null, service_id || null);
    const holidays = isHoliday(req.params.pageId, date);

    res.json({ date, slots, holidays: holidays.length > 0 ? holidays.map(h => h.name) : [] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});


// ══════════════════════════════════════════════════════════════
//  SECTION J – TEAM SCHEDULING OVERVIEW
// ══════════════════════════════════════════════════════════════

// GET /api/pages/:pageId/calendar/team-overview
app.get('/api/pages/:pageId/calendar/team-overview', auth, (req, res) => {
  try {
    const { from, to } = req.query;
    if (!from || !to) return res.status(400).json({ error: 'from and to parameters required' });

    // All active staff for this page
    const staff = db.prepare(
      'SELECT * FROM staff_members WHERE page_id=? AND active=1 ORDER BY sort_order, name'
    ).all(req.params.pageId);

    const services = db.prepare('SELECT * FROM services WHERE page_id=?').all(req.params.pageId);
    const serviceMap = Object.fromEntries(services.map(s => [s.id, s]));

    const teamView = staff.map(s => {
      // Schedule
      const sched = db.prepare('SELECT * FROM staff_schedules WHERE staff_id=? ORDER BY day_of_week').all(s.id);
      // Overrides
      const overrides = db.prepare(
        'SELECT * FROM staff_availability_overrides WHERE staff_id=? AND date >= ? AND date <= ? ORDER BY date'
      ).all(s.id, from, to);
      // Time-off
      const timeOff = db.prepare(
        `SELECT * FROM staff_time_off WHERE staff_id=? AND status='approved'
         AND start_datetime < ? AND end_datetime > ?`
      ).all(s.id, to + 'T23:59:59', from + 'T00:00:00');
      // Bookings
      const bookings = db.prepare(
        `SELECT b.*, s.name as service_name
         FROM bookings b
         JOIN services s ON b.service_id = s.id
         JOIN staff_services ss ON ss.service_id = b.service_id
         WHERE ss.staff_id=? AND b.page_id=? AND b.date >= ? AND b.date <= ? AND b.status NOT IN ('cancelled')
         ORDER BY b.date, b.time_slot`
      ).all(s.id, req.params.pageId, from, to);

      return {
        staff: { id: s.id, name: s.name, email: s.email, role: s.role, color: s.color },
        schedule: sched,
        overrides,
        time_off: timeOff,
        bookings: bookings.map(b => ({
          id: b.id, date: b.date, time_slot: b.time_slot,
          duration_min: b.duration_min, visitor_name: b.visitor_name,
          service_name: b.service_name, status: b.status
        }))
      };
    });

    res.json({ from, to, team: teamView });
  } catch (e) { res.status(500).json({ error: e.message }); }
});


// ══════════════════════════════════════════════════════════════
//  SECTION K – HOLIDAYS
// ══════════════════════════════════════════════════════════════

// GET /api/pages/:pageId/holidays
app.get('/api/pages/:pageId/holidays', auth, (req, res) => {
  try {
    const rows = db.prepare(
      'SELECT * FROM holidays WHERE page_id=? ORDER BY date DESC'
    ).all(req.params.pageId);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/pages/:pageId/holidays
app.post('/api/pages/:pageId/holidays', auth, (req, res) => {
  try {
    const { name, date, recurring_yearly } = req.body;
    if (!name || !date) return res.status(400).json({ error: 'name and date are required' });

    const id = uuidv4();
    db.prepare(
      'INSERT INTO holidays (id,page_id,name,date,recurring_yearly) VALUES (?,?,?,?,?)'
    ).run(id, req.params.pageId, name, date, recurring_yearly ? 1 : 0);

    _logAudit(req.admin.id, 'holiday_create', `Added holiday "${name}" on ${date}`);
    res.json({ id, message: 'Holiday added' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/pages/:pageId/holidays/:id
app.delete('/api/pages/:pageId/holidays/:id', auth, (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM holidays WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
    if (!row) return res.status(404).json({ error: 'Holiday not found' });
    db.prepare('DELETE FROM holidays WHERE id=?').run(req.params.id);
    _logAudit(req.admin.id, 'holiday_delete', `Deleted holiday ${row.name}`);
    res.json({ message: 'Deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});


// ══════════════════════════════════════════════════════════════
//  SECTION L – ENHANCED BOOKING REMINDERS
// ══════════════════════════════════════════════════════════════

// POST /api/pages/:pageId/reminders/schedule
app.post('/api/pages/:pageId/reminders/schedule', auth, (req, res) => {
  try {
    const { booking_id, type, timing } = req.body;
    if (!booking_id || !type || !timing)
      return res.status(400).json({ error: 'booking_id, type, and timing are required' });

    const validTypes = ['email','sms','whatsapp','push'];
    if (!validTypes.includes(type))
      return res.status(400).json({ error: `type must be one of: ${validTypes.join(', ')}` });

    const validTimings = ['1h_before','24h_before','1week_before'];
    if (!validTimings.includes(timing))
      return res.status(400).json({ error: `timing must be one of: ${validTimings.join(', ')}` });

    const booking = db.prepare('SELECT * FROM bookings WHERE id=? AND page_id=?').get(booking_id, req.params.pageId);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    // Calculate scheduled_at
    const bookingDate = new Date(`${booking.date}T${booking.time_slot}:00`);
    let scheduledAt;
    switch (timing) {
      case '1h_before':   scheduledAt = new Date(bookingDate.getTime() - 3600000); break;
      case '24h_before':  scheduledAt = new Date(bookingDate.getTime() - 86400000); break;
      case '1week_before':scheduledAt = new Date(bookingDate.getTime() - 7 * 86400000); break;
    }

    // Build payload with location and directions
    const page = db.prepare('SELECT title, domain FROM pages WHERE id=?').get(req.params.pageId);
    const payload = {
      booking_id,
      visitor_name: booking.visitor_name,
      visitor_email: booking.visitor_email,
      visitor_phone: booking.visitor_phone,
      date: booking.date,
      time_slot: booking.time_slot,
      duration_min: booking.duration_min,
      meet_link: booking.meet_link,
      page_title: page?.title,
      page_domain: page?.domain,
      directions_link: page?.domain ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(page.domain)}` : null
    };

    const id = uuidv4();
    db.prepare(
      'INSERT INTO booking_reminders (id,booking_id,page_id,type,timing,scheduled_at,payload) VALUES (?,?,?,?,?,?,?)'
    ).run(id, booking_id, req.params.pageId, type, timing, scheduledAt.toISOString(), JSON.stringify(payload));

    _logAudit(req.admin.id, 'reminder_schedule', `Scheduled ${type} reminder ${timing} for booking ${booking_id}`);
    res.json({ id, scheduled_at: scheduledAt.toISOString() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/pages/:pageId/reminders
app.get('/api/pages/:pageId/reminders', auth, (req, res) => {
  try {
    const { booking_id, status } = req.query;
    let sql = 'SELECT * FROM booking_reminders WHERE page_id=?';
    const params = [req.params.pageId];
    if (booking_id) { sql += ' AND booking_id=?'; params.push(booking_id); }
    if (status)     { sql += ' AND status=?'; params.push(status); }
    sql += ' ORDER BY scheduled_at DESC';

    const rows = db.prepare(sql).all(...params);
    const parsed = rows.map(r => ({ ...r, payload: JSON.parse(r.payload || '{}') }));
    res.json(parsed);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/pages/:pageId/reminders/:id
app.delete('/api/pages/:pageId/reminders/:id', auth, (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM booking_reminders WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
    if (!row) return res.status(404).json({ error: 'Reminder not found' });
    db.prepare('UPDATE booking_reminders SET status=\'cancelled\' WHERE id=?').run(req.params.id);
    res.json({ message: 'Reminder cancelled' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});


// ══════════════════════════════════════════════════════════════
//  SECTION M – REMINDER DISPATCH JOB (enhanced)
// ══════════════════════════════════════════════════════════════

// ── Enhanced reminder dispatcher (replaces/extends the simple one in server.js) ──
setInterval(() => {
  try {
    const now = new Date();
    const windowEnd = new Date(now.getTime() + 5 * 60000); // next 5 min window

    const due = db.prepare(
      `SELECT r.*, b.visitor_name, b.visitor_email, b.visitor_phone, b.date, b.time_slot,
              b.meet_link, b.duration_min, b.notes, p.title as page_title
       FROM booking_reminders r
       JOIN bookings b ON r.booking_id = b.id
       JOIN pages p ON b.page_id = p.id
       WHERE r.status = 'pending' AND r.scheduled_at <= ?`
    ).all(windowEnd.toISOString());

    due.forEach(rem => {
      const p = JSON.parse(rem.payload || '{}');
      let sent = false;

      // Build message content
      const timeLabel = {
        '1h_before': 'in 1 hour',
        '24h_before': 'tomorrow',
        '1week_before': 'in 1 week'
      }[rem.timing] || 'soon';

      const meetHtml = p.meet_link
        ? `<p><strong>Meeting Link:</strong> <a href="${p.meet_link}">${p.meet_link}</a></p>` : '';
      const directionsHtml = p.directions_link
        ? `<p><strong>Directions:</strong> <a href="${p.directions_link}">Get Directions</a></p>` : '';

      if (rem.type === 'email' && p.visitor_email) {
        try {
          sendEmail({
            to: p.visitor_email,
            subject: `Reminder: Your ${p.page_title || ''} booking is ${timeLabel}`,
            html: `<p>Hi ${p.visitor_name},</p>
                   <p>This is a friendly reminder that your booking is <strong>${timeLabel}</strong>.</p>
                   <p><strong>Date:</strong> ${p.date}<br><strong>Time:</strong> ${p.time_slot}</p>
                   ${meetHtml}${directionsHtml}
                   <p>We look forward to seeing you!</p>`
          });
          sent = true;
        } catch (e) { console.error('[Reminder] Email failed:', e.message); }
      }

      if (rem.type === 'whatsapp' && p.visitor_phone) {
        try {
          const msg = `⏰ Reminder: Your booking at ${p.page_title || 'BookMe'} is ${timeLabel} (${p.date} at ${p.time_slot}).`;
          const extra = [];
          if (p.meet_link) extra.push(`Join: ${p.meet_link}`);
          if (p.directions_link) extra.push(`Directions: ${p.directions_link}`);
          sendWhatsApp({ phone: p.visitor_phone, pageId: rem.page_id, message: msg + (extra.length ? '\n' + extra.join('\n') : '') });
          sent = true;
        } catch (e) { console.error('[Reminder] WhatsApp failed:', e.message); }
      }

      if (rem.type === 'sms' && p.visitor_phone) {
        // SMS via Twilio (placeholder – same endpoint as WhatsApp with messaging_service_sid)
        try {
          const msg = `Reminder: Your ${p.page_title || 'booking'} is ${timeLabel} on ${p.date} at ${p.time_slot}.`;
          if (p.meet_link) msg += ` Link: ${p.meet_link}`;
          sendWhatsApp({ phone: p.visitor_phone, pageId: rem.page_id, message: msg });
          sent = true;
        } catch (e) { console.error('[Reminder] SMS failed:', e.message); }
      }

      if (rem.type === 'push') {
        // Push notifications handled via WebSocket broadcast (real-time) or a push service
        try {
          broadcast({ type: 'push_reminder', data: p }, rem.page_id);
          sent = true;
        } catch (e) { console.error('[Reminder] Push failed:', e.message); }
      }

      db.prepare(
        'UPDATE booking_reminders SET status=?, sent_at=datetime(\'now\') WHERE id=?'
      ).run(sent ? 'sent' : 'failed', rem.id);
    });
  } catch (e) {
    console.error('[Reminder Job] Error:', e.message);
  }
}, 60000); // check every minute


// ══════════════════════════════════════════════════════════════
//  SECTION N – RECURRING EVENT ENGINE
// ══════════════════════════════════════════════════════════════

function generateRecurringBookings(templateId) {
  try {
    const tpl = db.prepare('SELECT * FROM schedule_templates WHERE id=?').get(templateId);
    if (!tpl || !tpl.active) return { generated: 0, skipped: 0 };

    const serviceIds = JSON.parse(tpl.service_ids || '[]');
    const staffIds   = JSON.parse(tpl.staff_ids || '[]');
    const daysOfWeek = JSON.parse(tpl.days_of_week || '[]');
    const slotDur    = tpl.slot_duration_min || 30;
    const startTime  = tpl.start_time;
    const endTime    = tpl.end_time;

    if (serviceIds.length === 0) return { generated: 0, skipped: 0, reason: 'no services' };

    const validFrom = new Date(tpl.valid_from);
    const validUntil = tpl.valid_until ? new Date(tpl.valid_until) : new Date(validFrom);
    validUntil.setFullYear(validUntil.getFullYear() + 1); // default 1 year max
    const maxOccurrences = 365; // safety cap

    let count = 0;
    let skipped = 0;
    const [sh, sm] = startTime.split(':').map(Number);
    let cursor = new Date(validFrom);
    cursor.setHours(sh, sm, 0, 0);

    const today = new Date(); today.setHours(0,0,0,0);
    const limit = new Date(Math.min(validUntil.getTime(), today.getTime() + 365 * 86400000));

    while (cursor <= limit && count < maxOccurrences) {
      const dow = cursor.getDay();
      const dateStr = cursor.toISOString().split('T')[0];

      // Check frequency
      let matchesFrequency = false;
      switch (tpl.frequency) {
        case 'daily':
          matchesFrequency = true;
          break;
        case 'weekly':
          matchesFrequency = daysOfWeek.includes(dow);
          break;
        case 'biweekly':
          // Check if week number is even/odd relative to valid_from
          const weekDiff = Math.floor((cursor - validFrom) / (7 * 86400000));
          matchesFrequency = daysOfWeek.includes(dow) && (weekDiff % (tpl.interval_number || 2) === 0);
          break;
        case 'monthly':
          matchesFrequency = cursor.getDate() === validFrom.getDate() && daysOfWeek.includes(dow);
          break;
        case 'custom':
          matchesFrequency = daysOfWeek.includes(dow);
          break;
      }

      if (matchesFrequency) {
        // Check holidays
        const holidays = isHoliday(tpl.page_id, dateStr);
        if (holidays.length > 0) {
          skipped++;
        } else {
          // For each service in the template, create instances for each staff
          serviceIds.forEach(svcId => {
            const applicableStaff = staffIds.length > 0
              ? staffIds
              : db.prepare('SELECT staff_id FROM staff_services WHERE service_id=?').all(svcId).map(r => r.staff_id);

            applicableStaff.forEach(staffId => {
              // Check staff time-off
              const dayStart = `${dateStr}T00:00:00`;
              const dayEnd   = `${dateStr}T23:59:59`;
              const toff = isStaffOnTimeOff(staffId, dayStart, dayEnd);
              if (toff.length > 0) {
                skipped++;
                return;
              }

              // Check if instance already exists
              const existing = db.prepare(
                'SELECT id FROM recurring_booking_instances WHERE template_id=? AND date=? AND time_slot=? AND status!=\'cancelled\''
              ).get(templateId, dateStr, startTime);
              if (existing) return;

              const instId = uuidv4();
              db.prepare(
                'INSERT INTO recurring_booking_instances (id,template_id,date,time_slot) VALUES (?,?,?,?)'
              ).run(instId, templateId, dateStr, startTime);
              count++;
            });
          });
        }
      }

      // Advance cursor
      cursor = new Date(cursor.getTime() + 86400000);
    }

    return { generated: count, skipped };
  } catch (e) {
    console.error('[Recurring] Error generating for template', templateId, ':', e.message);
    return { generated: 0, skipped: 0, error: e.message };
  }
}

// POST /api/pages/:pageId/recurring/generate
app.post('/api/pages/:pageId/recurring/generate', auth, (req, res) => {
  try {
    const { template_id } = req.body;
    if (!template_id)
      return res.status(400).json({ error: 'template_id is required' });

    const tpl = db.prepare(
      'SELECT * FROM schedule_templates WHERE id=? AND page_id=? LIMIT 1'
    ).get(template_id, req.params.pageId);
    if (!tpl) return res.status(404).json({ error: 'Template not found' });

    const result = generateRecurringBookings(template_id);
    _logAudit(req.admin.id, 'recurring_generate',
      `Generated ${result.generated} instances (skipped ${result.skipped}) from template ${template_id}`);
    res.json({ template_id, ...result });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/pages/:pageId/recurring/instances
app.get('/api/pages/:pageId/recurring/instances', auth, (req, res) => {
  try {
    const { template_id, from, to, status } = req.query;
    let sql = `SELECT ri.*, t.name as template_name
               FROM recurring_booking_instances ri
               JOIN schedule_templates t ON ri.template_id = t.id
               WHERE t.page_id=?`;
    const params = [req.params.pageId];
    if (template_id) { sql += ' AND ri.template_id=?'; params.push(template_id); }
    if (from) { sql += ' AND ri.date >= ?'; params.push(from); }
    if (to)   { sql += ' AND ri.date <= ?'; params.push(to); }
    if (status) { sql += ' AND ri.status=?'; params.push(status); }
    sql += ' ORDER BY ri.date DESC, ri.time_slot';
    res.json(db.prepare(sql).all(...params));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── Auto-generate instances for active templates on startup and daily ──
function runRecurringEngine() {
  const activeTpls = db.prepare('SELECT id FROM schedule_templates WHERE active=1').all();
  activeTpls.forEach(t => {
    const result = generateRecurringBookings(t.id);
    if (result.generated > 0) {
      console.log(`[Recurring] Template ${t.id}: generated ${result.generated} instances`);
    }
  });
}

// Run once on patch load
runRecurringEngine();

// Run daily at midnight
setInterval(runRecurringEngine, 86400000);


// ══════════════════════════════════════════════════════════════
//  SECTION O – CALENDAR INTEGRATION STATUS & MANAGEMENT
// ══════════════════════════════════════════════════════════════

// GET /api/pages/:pageId/calendar/integrations
app.get('/api/pages/:pageId/calendar/integrations', auth, (req, res) => {
  try {
    const rows = db.prepare(
      'SELECT id, provider, calendar_id, expires_at, created_at, updated_at FROM calendar_integrations WHERE page_id=?'
    ).all(req.params.pageId);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/pages/:pageId/calendar/integrations/:id
app.delete('/api/pages/:pageId/calendar/integrations/:id', auth, (req, res) => {
  try {
    const row = db.prepare(
      'SELECT * FROM calendar_integrations WHERE id=? AND page_id=?'
    ).get(req.params.id, req.params.pageId);
    if (!row) return res.status(404).json({ error: 'Integration not found' });
    db.prepare('DELETE FROM calendar_integrations WHERE id=?').run(req.params.id);
    _logAudit(req.admin.id, 'integration_delete', `Removed ${row.provider} integration`);
    res.json({ message: 'Integration removed' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});


// ══════════════════════════════════════════════════════════════
//  SECTION P – CALENDAR INTEGRATION ROUTES REGISTRATION LOG
// ══════════════════════════════════════════════════════════════

console.log('  📅 Calendar & Scheduling patch loaded successfully');
console.log('     → Staff overrides, time-off, schedule templates');
console.log('     → iCal feeds (page + per-staff)');
console.log('     → Google Calendar + Outlook OAuth2');
console.log('     → Calendar view, team overview, slots');
console.log('     → Enhanced reminders (email/sms/whatsapp/push)');
console.log('     → Recurring event engine');
console.log('     → Holidays');
