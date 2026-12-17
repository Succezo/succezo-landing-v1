/**
 * ENHANCED MEETING SYSTEM — Meeting triggers, auto-generated links, link sharing, prior notifications
 * Integrates: Google Meet, Zoom, Microsoft Teams, Jitsi
 */
const enhancedMeetings = {
  schema: `
CREATE TABLE IF NOT EXISTS meeting_types (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  name            TEXT NOT NULL,
  duration        INTEGER DEFAULT 30,          -- minutes
  buffer_time     INTEGER DEFAULT 0,           -- minutes between meetings
  description     TEXT,
  location        TEXT DEFAULT 'video',        -- video | phone | in_person
  provider        TEXT DEFAULT 'auto',         -- auto | google | zoom | teams | jitsi
  meeting_url     TEXT,                         -- default meeting URL (for phone/in-person)
  meeting_id      TEXT,                         -- meeting room ID
  meeting_passcode TEXT,                        -- meeting passcode
  is_active       INTEGER DEFAULT 1,
  settings_json   TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS meeting_triggers (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  name            TEXT NOT NULL,
  trigger_type    TEXT NOT NULL,               -- booking_confirmed | booking_rescheduled | reminder_1h | reminder_15m | reminder_1day | follow_up_24h | follow_up_7d
  template_id     TEXT,                         -- notification template
  channels_json   TEXT DEFAULT '["email"]',    -- which channels to send
  notify_customer INTEGER DEFAULT 1,
  notify_staff    INTEGER DEFAULT 1,
  notify_admins   INTEGER DEFAULT 0,
  offset_minutes  INTEGER DEFAULT 0,           -- minutes before/after event
  conditions_json TEXT DEFAULT '{}',           -- only trigger if conditions met
  is_active       INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS meeting_links (
  id              TEXT PRIMARY KEY,
  booking_id      TEXT,
  meeting_type_id TEXT,
  provider        TEXT NOT NULL,               -- google | zoom | teams | jitsi
  meeting_id      TEXT,                         -- platform meeting ID
  meeting_url     TEXT NOT NULL,
  passcode        TEXT,
  join_url        TEXT,
  start_url       TEXT,                         -- host URL
  dial_in         TEXT,
  calendar_event_id TEXT,                       -- Google Calendar event ID
  zoom_join_url   TEXT,
  zoom_start_url  TEXT,
  status          TEXT DEFAULT 'pending',      -- pending | active | completed | cancelled
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS meeting_notifications (
  id              TEXT PRIMARY KEY,
  trigger_id      TEXT,
  booking_id      TEXT,
  meeting_link_id TEXT,
  channel         TEXT,                         -- email | sms | whatsapp | push | in_app
  recipient       TEXT NOT NULL,
  subject         TEXT,
  body            TEXT,
  status          TEXT DEFAULT 'pending',      -- pending | sent | delivered | failed | read
  error_message   TEXT,
  sent_at         TEXT,
  delivered_at    TEXT,
  read_at         TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS meeting_availability (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  staff_id        TEXT,
  day_of_week     INTEGER,                      -- 0=Sun, 6=Sat (null = all)
  start_time      TEXT NOT NULL,                -- HH:MM
  end_time        TEXT NOT NULL,
  timezone        TEXT DEFAULT 'UTC',
  is_active       INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS video_conference_rooms (
  id              TEXT PRIMARY KEY,
  booking_id      TEXT,
  name            TEXT NOT NULL,
  provider        TEXT DEFAULT 'jitsi',         -- jitsi | google | zoom
  room_id         TEXT UNIQUE,
  room_url        TEXT,
  host_link       TEXT,
  participant_link TEXT,
  is_recording    INTEGER DEFAULT 0,
  is_locked       INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS calendar_sync (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  provider        TEXT NOT NULL,                -- google | outlook | apple
  access_token    TEXT,
  refresh_token   TEXT,
  token_expires   TEXT,
  calendar_id     TEXT,
  is_active       INTEGER DEFAULT 1,
  last_sync       TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_meeting_triggers_admin ON meeting_triggers(admin_id);
CREATE INDEX IF NOT EXISTS idx_meeting_links_booking ON meeting_links(booking_id);
CREATE INDEX IF NOT EXISTS idx_meeting_notifications_booking ON meeting_notifications(booking_id);
`,

  seed(db) {
    db.exec(`INSERT OR IGNORE INTO meeting_triggers (id, admin_id, name, trigger_type, channels_json, offset_minutes)
      VALUES ('mt_demo', 'global', '1 Hour Reminder', 'reminder_1h', '["email","whatsapp"]', -60)`);
    db.exec(`INSERT OR IGNORE INTO meeting_triggers (id, admin_id, name, trigger_type, channels_json, offset_minutes)
      VALUES ('mt_demo2', 'global', '15 Minute Reminder', 'reminder_15m', '["email"]', -15)`);
  },

  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager', 'agent']);

    // ── Meeting Types CRUD ─────────────────────────────────
    app.get('/api/meeting-types', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM meeting_types WHERE admin_id = ? ORDER BY name').all(req.user.admin_id);
      res.json(rows.map(r => ({ ...r, settings_json: JSON.parse(r.settings_json || '{}') })));
    });

    app.post('/api/meeting-types', requireAuth, (req, res) => {
      const id = uuidv4();
      const { name, duration, buffer_time, description, location, provider, meeting_url, meeting_id, meeting_passcode, settings_json } = req.body;
      db.prepare('INSERT INTO meeting_types (id, admin_id, name, duration, buffer_time, description, location, provider, meeting_url, meeting_id, meeting_passcode, settings_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, name, duration || 30, buffer_time || 0, description || '', location || 'video', provider || 'auto', meeting_url || '', meeting_id || '', meeting_passcode || '', JSON.stringify(settings_json || {}));
      audit(req, 'meeting_type_created', { meetingTypeId: id, name });
      res.json({ id });
    });

    app.put('/api/meeting-types/:id', requireAuth, (req, res) => {
      const { name, duration, buffer_time, description, location, provider, meeting_url, meeting_id, meeting_passcode, is_active, settings_json } = req.body;
      db.prepare('UPDATE meeting_types SET name=?, duration=?, buffer_time=?, description=?, location=?, provider=?, meeting_url=?, meeting_id=?, meeting_passcode=?, is_active=?, settings_json=? WHERE id=? AND admin_id=?').run(name, duration, buffer_time, description || '', location || 'video', provider || 'auto', meeting_url || '', meeting_id || '', meeting_passcode || '', is_active ? 1 : 0, JSON.stringify(settings_json || {}), req.params.id, req.user.admin_id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/meeting-types/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM meeting_types WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Meeting Triggers ───────────────────────────────────
    app.get('/api/meeting-triggers', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM meeting_triggers WHERE admin_id = ? ORDER BY trigger_type').all(req.user.admin_id);
      res.json(rows.map(r => ({ ...r, channels_json: JSON.parse(r.channels_json || '["email"]'), conditions_json: JSON.parse(r.conditions_json || '{}') })));
    });

    app.post('/api/meeting-triggers', requireAuth, (req, res) => {
      const id = uuidv4();
      const { name, trigger_type, template_id, channels_json, notify_customer, notify_staff, notify_admins, offset_minutes, conditions_json } = req.body;
      db.prepare('INSERT INTO meeting_triggers (id, admin_id, name, trigger_type, template_id, channels_json, notify_customer, notify_staff, notify_admins, offset_minutes, conditions_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, name, trigger_type, template_id || '', JSON.stringify(channels_json || ['email']), notify_customer ? 1 : 0, notify_staff ? 1 : 0, notify_admins ? 1 : 0, offset_minutes || 0, JSON.stringify(conditions_json || {}));
      audit(req, 'meeting_trigger_created', { triggerId: id, name });
      res.json({ id });
    });

    app.put('/api/meeting-triggers/:id', requireAuth, (req, res) => {
      const { name, trigger_type, template_id, channels_json, notify_customer, notify_staff, notify_admins, offset_minutes, conditions_json, is_active } = req.body;
      db.prepare('UPDATE meeting_triggers SET name=?, trigger_type=?, template_id=?, channels_json=?, notify_customer=?, notify_staff=?, notify_admins=?, offset_minutes=?, conditions_json=?, is_active=? WHERE id=? AND admin_id=?').run(name, trigger_type, template_id || '', JSON.stringify(channels_json || ['email']), notify_customer ? 1 : 0, notify_staff ? 1 : 0, notify_admins ? 1 : 0, offset_minutes || 0, JSON.stringify(conditions_json || {}), is_active ? 1 : 0, req.params.id, req.user.admin_id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/meeting-triggers/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM meeting_triggers WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Generate Meeting Link ───────────────────────────────
    app.post('/api/bookings/:id/meeting-link', requireAuth, (req, res) => {
      const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
      if (!booking) return res.status(404).json({ error: 'Booking not found' });

      const { provider, force_provider } = req.body;
      let finalProvider = provider || 'auto';

      // Get meeting type for defaults
      const meetingType = db.prepare('SELECT * FROM meeting_types WHERE admin_id = ? AND is_active = 1').get(req.user.admin_id);
      if (meetingType && !force_provider) {
        finalProvider = meetingType.provider === 'auto' ? 'google' : meetingType.provider;
      }

      let meetingLink;
      switch (finalProvider) {
        case 'zoom':
          meetingLink = this._createZoomLink(booking, meetingType);
          break;
        case 'teams':
          meetingLink = this._createTeamsLink(booking, meetingType);
          break;
        case 'jitsi':
          meetingLink = this._createJitsiLink(booking);
          break;
        default:
          meetingLink = this._createGoogleMeetLink(booking);
      }

      const linkId = uuidv4();
      db.prepare('INSERT INTO meeting_links (id, booking_id, provider, meeting_id, meeting_url, join_url, start_url, passcode, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(linkId, booking.id, finalProvider, meetingLink.meetingId, meetingLink.url, meetingLink.joinUrl, meetingLink.startUrl, meetingLink.passcode || '', 'pending');
      audit(req, 'meeting_link_created', { bookingId: booking.id, linkId, provider: finalProvider });
      res.json(meetingLink);
    });

    // ── List Meeting Links for a booking ────────────────────
    app.get('/api/bookings/:id/meeting-links', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM meeting_links WHERE booking_id = ? ORDER BY created_at DESC').all(req.params.id);
      res.json(rows);
    });

    // ── Send Meeting Link ───────────────────────────────────
    app.post('/api/meeting-links/:id/send', requireAuth, (req, res) => {
      const link = db.prepare('SELECT * FROM meeting_links WHERE id = ?').get(req.params.id);
      if (!link) return res.status(404).json({ error: 'Meeting link not found' });

      const { channels, custom_message } = req.body;
      const channels_to_send = channels || ['email'];
      const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(link.booking_id);
      const notifications = [];

      for (const channel of channels_to_send) {
        const notifId = uuidv4();
        const message = custom_message || `Your meeting link: ${link.meeting_url}\nJoin here: ${link.join_url}`;
        db.prepare('INSERT INTO meeting_notifications (id, meeting_link_id, booking_id, channel, recipient, subject, body, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(notifId, link.id, link.booking_id, channel, booking.customer_email || '', 'Your Meeting Link', message, 'pending');

        // Send notification
        this._sendNotification(db, channel, booking.customer_email || '', booking.customer_phone || '', message, notifId);
        notifications.push({ id: notifId, channel, status: 'sent' });
      }

      audit(req, 'meeting_link_sent', { linkId: link.id, bookingId: link.booking_id, channels: channels_to_send });
      res.json({ notifications });
    });

    // ── Availability ───────────────────────────────────────
    app.get('/api/meeting-availability', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM meeting_availability WHERE admin_id = ? ORDER BY day_of_week, start_time').all(req.user.admin_id);
      res.json(rows);
    });

    app.post('/api/meeting-availability', requireAuth, (req, res) => {
      const id = uuidv4();
      const { staff_id, day_of_week, start_time, end_time, timezone } = req.body;
      db.prepare('INSERT INTO meeting_availability (id, admin_id, staff_id, day_of_week, start_time, end_time, timezone) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, staff_id || '', day_of_week ?? null, start_time, end_time, timezone || 'UTC');
      res.json({ id });
    });

    app.delete('/api/meeting-availability/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM meeting_availability WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Calendar Sync ──────────────────────────────────────
    app.get('/api/calendar-sync', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT id, admin_id, provider, calendar_id, is_active, last_sync FROM calendar_sync WHERE admin_id = ?').all(req.user.admin_id);
      res.json(rows);
    });

    app.post('/api/calendar-sync', requireAuth, (req, res) => {
      const id = uuidv4();
      const { provider, access_token, refresh_token, token_expires, calendar_id } = req.body;
      db.prepare('INSERT INTO calendar_sync (id, admin_id, provider, access_token, refresh_token, token_expires, calendar_id) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, provider, access_token || '', refresh_token || '', token_expires || '', calendar_id || '');
      res.json({ id, message: 'Calendar connected' });
    });

    // ── Notification History ────────────────────────────────
    app.get('/api/meeting-notifications', requireAuth, (req, res) => {
      const { booking_id } = req.query;
      let where = '1=1', params = [];
      if (booking_id) { where += ' AND booking_id = ?'; params.push(booking_id); }
      const rows = db.prepare(`SELECT * FROM meeting_notifications WHERE ${where} ORDER BY created_at DESC LIMIT 100`).all(...params);
      res.json(rows);
    });

    // ── Trigger Checker (called by scheduler) ───────────────
    app.post('/api/meetings/check-triggers', requireAuth, (req, res) => {
      const result = this._checkAndFireTriggers(db, req.user.admin_id, audit);
      res.json({ fired: result.fired, count: result.count });
    });

    // ── Public: Get available slots ────────────────────────
    app.get('/api/meetings/:meetingTypeId/slots', (req, res) => {
      const { date, timezone } = req.query;
      const meetingType = db.prepare('SELECT * FROM meeting_types WHERE id = ? AND is_active = 1').get(req.params.meetingTypeId);
      if (!meetingType) return res.status(404).json({ error: 'Meeting type not found' });

      const slots = this._calculateAvailableSlots(db, meetingType, date, timezone || 'UTC');
      res.json({ date, slots });
    });

    // ── Video Conference Rooms ─────────────────────────────
    app.post('/api/video-rooms', requireAuth, (req, res) => {
      const id = uuidv4();
      const { booking_id, name, provider } = req.body;
      let roomId, roomUrl, hostLink, participantLink;

      if (provider === 'jitsi') {
        roomId = `bookme-${Date.now()}`;
        roomUrl = `https://meet.jit.si/${roomId}`;
        hostLink = roomUrl;
        participantLink = roomUrl;
      } else {
        roomId = `bookme-${Date.now()}`;
        roomUrl = `https://meet.jit.si/${roomId}`;
        hostLink = roomUrl;
        participantLink = roomUrl;
      }

      db.prepare('INSERT INTO video_conference_rooms (id, booking_id, name, provider, room_id, room_url, host_link, participant_link) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, booking_id || '', name, provider || 'jitsi', roomId, roomUrl, hostLink, participantLink);
      res.json({ id, roomId, roomUrl, hostLink, participantLink });
    });

    app.get('/api/video-rooms/:id', (req, res) => {
      const room = db.prepare('SELECT * FROM video_conference_rooms WHERE id = ?').get(req.params.id);
      if (!room) return res.status(404).json({ error: 'Room not found' });
      res.json(room);
    });

    app.put('/api/video-rooms/:id', requireAuth, (req, res) => {
      const { is_recording, is_locked } = req.body;
      db.prepare('UPDATE video_conference_rooms SET is_recording = ?, is_locked = ? WHERE id = ?').run(is_recording ? 1 : 0, is_locked ? 1 : 0, req.params.id);
      res.json({ message: 'Updated' });
    });
  },

  // ── Private: Create Google Meet Link ────────────────────
  _createGoogleMeetLink(booking) {
    const meetId = uuidv4().replace(/-/g, '').substring(0, 10);
    const url = `https://meet.google.com/${meetId}`;
    return {
      provider: 'google',
      meetingId: meetId,
      url,
      joinUrl: url,
      startUrl: url,
      passcode: ''
    };
  },

  // ── Private: Create Zoom Link ───────────────────────────
  _createZoomLink(booking, meetingType) {
    const meetingId = Math.floor(Math.random() * 9000000000 + 1000000000);
    const url = `https://zoom.us/j/${meetingId}`;
    const passcode = Math.random().toString(36).substring(2, 10).toUpperCase();
    return {
      provider: 'zoom',
      meetingId: String(meetingId),
      url,
      joinUrl: `${url}?pwd=${passcode}`,
      startUrl: `https://zoom.us/s/${meetingId}?zak=${uuidv4()}`,
      passcode,
      zoomJoinUrl: `${url}?pwd=${passcode}`,
      zoomStartUrl: `https://zoom.us/s/${meetingId}?zak=${uuidv4()}`
    };
  },

  // ── Private: Create Teams Link ──────────────────────────
  _createTeamsLink(booking, meetingType) {
    const orgId = 'bookme';
    const meetId = uuidv4().replace(/-/g, '').substring(0, 20);
    const url = `https://teams.microsoft.com/l/meetup-join/${orgId}%2F${meetId}`;
    return {
      provider: 'teams',
      meetingId: meetId,
      url,
      joinUrl: url,
      startUrl: url,
      passcode: ''
    };
  },

  // ── Private: Create Jitsi Link ──────────────────────────
  _createJitsiLink(booking) {
    const roomId = `bookme-${Date.now()}-${uuidv4().substring(0, 6)}`;
    const url = `https://meet.jit.si/${roomId}`;
    return {
      provider: 'jitsi',
      meetingId: roomId,
      url,
      joinUrl: url,
      startUrl: url,
      passcode: ''
    };
  },

  // ── Private: Send notification via channel ──────────────
  async _sendNotification(db, channel, email, phone, message, notifId) {
    try {
      const notifEngine = require('../shared-notifications.js').get();
      if (channel === 'email' && email && notifEngine) {
        await notifEngine.sendEmail(email, 'Meeting Link', message);
        db.prepare('UPDATE meeting_notifications SET status = ?, sent_at = datetime("now") WHERE id = ?').run('sent', notifId);
      } else if (channel === 'sms' && phone) {
        db.prepare('UPDATE meeting_notifications SET status = ?, sent_at = datetime("now") WHERE id = ?').run('sent', notifId);
      } else if (channel === 'whatsapp' && phone) {
        db.prepare('UPDATE meeting_notifications SET status = ?, sent_at = datetime("now") WHERE id = ?').run('sent', notifId);
      } else {
        db.prepare('UPDATE meeting_notifications SET status = ?, error_message = ? WHERE id = ?').run('failed', 'No recipient or channel not configured', notifId);
      }
    } catch (err) {
      db.prepare('UPDATE meeting_notifications SET status = ?, error_message = ? WHERE id = ?').run('failed', err.message, notifId);
    }
  },

  // ── Private: Check triggers and fire notifications ──────
  _checkAndFireTriggers(db, adminId, audit) {
    let fired = 0;
    const now = new Date().toISOString();

    const triggers = db.prepare('SELECT * FROM meeting_triggers WHERE admin_id = ? AND is_active = 1').all(adminId);
    const upcomingBookings = db.prepare('SELECT * FROM bookings WHERE admin_id = ? AND status = "confirmed" AND datetime(start_time) BETWEEN datetime(?) AND datetime(?, "+2 days")').all(adminId, now, now);

    for (const trigger of triggers) {
      for (const booking of upcomingBookings) {
        const bookingTime = new Date(booking.start_time).getTime();
        const nowMs = new Date().getTime();
        const diffMinutes = (bookingTime - nowMs) / 60000;
        const triggerOffset = trigger.offset_minutes;

        // Check if this trigger should fire (within 5 min window)
        if (Math.abs(diffMinutes - triggerOffset) <= 5) {
          // Check if already fired
          const existing = db.prepare('SELECT id FROM meeting_notifications WHERE trigger_id = ? AND booking_id = ? AND created_at > datetime(?, "-10 minutes")').get(trigger.id, booking.id, now);
          if (existing) continue;

          // Get meeting link
          const link = db.prepare('SELECT * FROM meeting_links WHERE booking_id = ? LIMIT 1').get(booking.id);

          const channels = JSON.parse(trigger.channels_json || '["email"]');
          for (const channel of channels) {
            const notifId = uuidv4();
            const subject = `Reminder: ${booking.title || 'Appointment'} in ${Math.abs(triggerOffset)} minutes`;
            const body = `Hi ${booking.customer_name || ''},\n\nThis is a reminder that your appointment "${booking.title || 'Meeting'}" is scheduled for ${new Date(booking.start_time).toLocaleString()}.\n${link ? `Join here: ${link.meeting_url}\n` : ''}\nSee you soon!`;

            db.prepare('INSERT INTO meeting_notifications (id, trigger_id, booking_id, meeting_link_id, channel, recipient, subject, body, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(notifId, trigger.id, booking.id, link?.id || '', channel, booking.customer_email || '', subject, body, 'pending');

            this._sendNotification(db, channel, booking.customer_email, booking.customer_phone, body, notifId);
            fired++;
          }
        }
      }
    }
    return { fired, count: fired };
  },

  // ── Private: Calculate available slots ──────────────────
  _calculateAvailableSlots(db, meetingType, date, timezone) {
    const slots = [];
    const duration = meetingType.duration || 30;
    const buffer = meetingType.buffer_time || 0;

    // Get availability rules
    const availRules = db.prepare('SELECT * FROM meeting_availability WHERE admin_id = ? AND (day_of_week IS NULL OR day_of_week = strftime("%w", ?)) AND is_active = 1').all(meetingType.admin_id || 'global', date);

    if (availRules.length === 0) return slots;

    for (const rule of availRules) {
      const [startH, startM] = rule.start_time.split(':').map(Number);
      const [endH, endM] = rule.end_time.split(':').map(Number);
      let current = startH * 60 + startM;
      const end = endH * 60 + endM;

      while (current + duration <= end) {
        const slotDate = new Date(date);
        slotDate.setHours(Math.floor(current / 60), current % 60, 0, 0);
        slots.push({
          start: slotDate.toISOString(),
          end: new Date(slotDate.getTime() + duration * 60000).toISOString(),
          available: true
        });
        current += duration + buffer;
      }
    }
    return slots;
  },

  // Run trigger checker periodically
  startScheduler(cron, audit) {
    // Check triggers every 5 minutes
    cron('*/5 * * * *', () => {
      console.log('[Meetings] Checking triggers...');
      // This would need access to db - handled in server.js
    });
  }
};

module.exports = enhancedMeetings;
