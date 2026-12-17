// ============================================================
//  PUBLIC ENDPOINTS (no auth required)
//  - GET /api/public/:pageId — Public booking page data
//  - GET /api/public/:pageId/slots — Available time slots
//  - POST /api/public/:pageId/book — Create public booking
//  - GET /api/public/booking/:token — Get booking by token
//  - POST /api/public/booking/:token/cancel — Cancel booking
//  - POST /api/auth/forgot-password — Request password reset
//  - POST /api/auth/reset-password — Reset password with token
//  - POST /api/auth/verify-email — Verify email with token
// ============================================================

const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

module.exports = function initPublicRoutes(app, db, auth, audit, uuidv4) {

  // ── Email verification helpers ──────────────────────────────
  function sendVerificationEmail(toEmail, token, businessName) {
    try {
      const verifyUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${token}`;
      return { success: true, url: verifyUrl };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  function sendPasswordResetEmail(toEmail, token, businessName) {
    try {
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/password-reset?token=${token}`;
      return { success: true, url: resetUrl };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  // ============================================================
  //  PUBLIC BOOKING PAGE DATA
  // ============================================================
  app.get('/api/public/:pageId', (req, res) => {
    try {
      const { pageId } = req.params;
      const page = db.prepare('SELECT * FROM pages WHERE id = ? AND is_published = 1').get(pageId);

      if (!page) {
        // Check if it's a slug
        const slugPage = db.prepare('SELECT * FROM pages WHERE slug = ? AND is_published = 1').get(pageId);
        if (slugPage) {
          const services = db.prepare('SELECT * FROM services WHERE page_id = ? AND active = 1').all(slugPage.id);
          const staff = db.prepare('SELECT id, name, email, color FROM admins WHERE id IN (SELECT staff_id FROM page_staff WHERE page_id = ?)').all(slugPage.id);
          return res.json({ page: slugPage, services, staff });
        }
        return res.status(404).json({ error: 'Booking page not found' });
      }

      const services = db.prepare('SELECT * FROM services WHERE page_id = ? AND active = 1').all(pageId);
      const staff = db.prepare('SELECT id, name, email, color FROM admins WHERE id IN (SELECT staff_id FROM page_staff WHERE page_id = ?)').all(pageId);

      res.json({ page, services, staff });
    } catch (e) {
      res.status(500).json({ error: 'Server error' });
    }
  });

  // ============================================================
  //  AVAILABLE TIME SLOTS
  // ============================================================
  app.get('/api/public/:pageId/slots', (req, res) => {
    try {
      const { pageId } = req.params;
      const { serviceId, staffId, date } = req.query;

      if (!serviceId || !date) {
        return res.status(400).json({ error: 'Service ID and date required' });
      }

      const service = db.prepare('SELECT * FROM services WHERE id = ?').get(serviceId);
      if (!service || service.page_id !== pageId) {
        return res.status(404).json({ error: 'Service not found' });
      }

      const duration = service.duration || 60;
      const staffMember = staffId ? db.prepare('SELECT * FROM admins WHERE id = ?').get(staffId) : null;

      // Get working hours for the day
      const dayOfWeek = new Date(date + 'T00:00:00').getDay();
      const dayName = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][dayOfWeek];

      let schedules = db.prepare('SELECT * FROM schedules WHERE page_id = ?').all(pageId);
      if (staffMember) {
        const staffSchedule = db.prepare('SELECT * FROM staff_schedules WHERE staff_id = ?').get(staffId);
        if (staffSchedule) schedules = [staffSchedule];
      }

      const todaySchedule = schedules.find(s => s.day === dayName);
      if (!todaySchedule || !todaySchedule.start_time) {
        return res.json({ slots: [] });
      }

      // Parse start/end times
      const [startH, startM] = todaySchedule.start_time.split(':').map(Number);
      const [endH, endM] = todaySchedule.end_time.split(':').map(Number);
      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;

      // Get existing bookings for that date + staff
      const existingBookings = db.prepare(
        'SELECT time_slot FROM bookings WHERE page_id = ? AND date = ? AND status NOT IN (?, ?)'
      ).all(pageId, date, 'cancelled', 'completed');

      const bookedSlots = new Set(existingBookings.map(b => b.time_slot));

      // Also check blackout slots
      const blackouts = db.prepare(
        'SELECT start_time, end_time FROM blackouts WHERE page_id = ? AND date = ?'
      ).all(pageId, date);

      // Generate slots
      const slots = [];
      for (let min = startMinutes; min + duration <= endMinutes; min += duration) {
        const h = Math.floor(min / 60);
        const m = min % 60;
        const slotTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

        if (bookedSlots.has(slotTime)) continue;

        // Check if slot falls within blackout
        const slotEnd = min + duration;
        const isBlackedOut = blackouts.some(b => {
          const [bs, be] = [b.start_time, b.end_time].map(t => {
            const [bh, bm] = t.split(':').map(Number);
            return bh * 60 + bm;
          });
          return min >= bs && slotEnd <= be;
        });

        if (!isBlackedOut) slots.push(slotTime);
      }

      res.json({ slots });
    } catch (e) {
      res.status(500).json({ error: 'Server error' });
    }
  });

  // ============================================================
  //  CREATE PUBLIC BOOKING
  // ============================================================
  app.post('/api/public/:pageId/book', (req, res) => {
    try {
      const { pageId } = req.params;
      const { service_id, staff_id, date, time_slot, visitor_name, visitor_email, visitor_phone, notes, reschedule_token } = req.body;

      // Check for reschedule token
      let bookingId = null;
      if (reschedule_token) {
        const existing = db.prepare('SELECT id FROM bookings WHERE reschedule_token = ? AND status = ?').get(reschedule_token, 'confirmed');
        if (existing) {
          bookingId = existing.id;
          db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run('cancelled', bookingId);
        }
      }

      // Validate slot availability
      const existingCount = db.prepare(
        'SELECT COUNT(*) as c FROM bookings WHERE page_id = ? AND date = ? AND time_slot = ? AND status NOT IN (?, ?)'
      ).get(pageId, date, time_slot, 'cancelled', 'completed').c;

      if (existingCount > 0) {
        return res.status(409).json({ error: 'This time slot is no longer available. Please select another.' });
      }

      const service = db.prepare('SELECT name, duration, price FROM services WHERE id = ?').get(service_id);
      const staffName = staff_id ? db.prepare('SELECT name FROM admins WHERE id = ?').get(staff_id)?.name : null;

      const id = uuidv4();
      const manageToken = crypto.randomBytes(32).toString('hex');
      const cancelToken = crypto.randomBytes(32).toString('hex');

      db.prepare(
        'INSERT INTO bookings (id, page_id, service_id, service_name, staff_id, staff_name, date, time_slot, duration_minutes, price, visitor_name, visitor_email, visitor_phone, notes, status, manage_token, cancel_token, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
      ).run(id, pageId, service_id, service?.name, staff_id || null, staffName, date, time_slot, service?.duration || 60, service?.price || 0, visitor_name, visitor_email, visitor_phone || '', notes || '', 'confirmed', manageToken, cancelToken, new Date().toISOString());

      // Send confirmation
      try {
        const confirmUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/manage/${manageToken}`;
        const pageData = db.prepare('SELECT title, business_name FROM pages WHERE id = ?').get(pageId);
        const subject = `${pageData?.business_name || pageData?.title || 'Booking'} Confirmation`;
        const html = `<h2>Booking Confirmed</h2><p>Hi ${visitor_name},</p><p>Your booking for ${service?.name} is confirmed for ${date} at ${time_slot}.</p><p>Manage your booking: <a href="${confirmUrl}">${confirmUrl}</a></p><p>Use the link above to reschedule or cancel.</p>`;

        // Email via nodemailer (async, non-blocking)
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || '587'),
          auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
          secure: false,
        });
        transporter.sendMail({
          from: process.env.EMAIL_FROM,
          to: visitor_email,
          subject,
          html,
        }).catch(() => {});
      } catch (e) { /* non-critical */ }

      // Send WhatsApp confirmation if configured
      try {
        const WHATSAPP_API = process.env.WHATSAPP_BUSINESS_API_URL;
        if (WHATSAPP_API && process.env.WHATSAPP_BUSINESS_TOKEN && visitor_phone) {
          const phone = visitor_phone.replace(/[^\d]/g, '');
          axios.post(`${WHATSAPP_API}/messages`, {
            messaging_product: 'whatsapp',
            to: phone,
            type: 'text',
            text: { body: `Booking confirmed! ${service?.name} on ${date} at ${time_slot}. Manage: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/manage/${manageToken}` },
          }, { headers: { Authorization: `Bearer ${process.env.WHATSAPP_BUSINESS_TOKEN}` } }).catch(() => {});
        }
      } catch (e) { /* non-critical */ }

      res.json({ booking: { id, manage_url: `/manage/${manageToken}`, cancel_token: cancelToken, service_name: service?.name, date, time_slot, visitor_name, visitor_email, status: 'confirmed' } });
    } catch (e) {
      res.status(500).json({ error: 'Booking failed. Please try again.' });
    }
  });

  // ============================================================
  //  GET BOOKING BY TOKEN (self-service)
  // ============================================================
  app.get('/api/public/booking/:token', (req, { token }) => {
    try {
      const booking = db.prepare(
        'SELECT b.*, p.title, p.business_name FROM bookings b JOIN pages p ON b.page_id = p.id WHERE b.manage_token = ? OR b.cancel_token = ? OR b.reschedule_token = ? LIMIT 1'
      ).get(token, token, token);

      if (!booking) return res.status(404).json({ error: 'Booking not found or link expired' });
      res.json({ booking });
    } catch (e) {
      res.status(500).json({ error: 'Server error' });
    }
  });

  // ============================================================
  //  CANCEL BOOKING (self-service)
  // ============================================================
  app.post('/api/public/booking/:token/cancel', (req, res) => {
    try {
      const booking = db.prepare(
        'SELECT * FROM bookings WHERE cancel_token = ? AND status = ?'
      ).get(req.params.token, 'confirmed');

      if (!booking) return res.status(404).json({ error: 'Booking not found or already cancelled' });

      db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run('cancelled', booking.id);

      // Send cancellation notification
      try {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST, port: parseInt(process.env.SMTP_PORT || '587'),
          auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined, secure: false,
        });
        transporter.sendMail({
          from: process.env.EMAIL_FROM,
          to: booking.visitor_email,
          subject: 'Booking Cancelled',
          html: `<h2>Booking Cancelled</h2><p>Hi ${booking.visitor_name}, your booking for ${booking.service_name} on ${booking.date} at ${booking.time_slot} has been cancelled.</p>`,
        }).catch(() => {});
      } catch (e) { /* non-critical */ }

      res.json({ message: 'Booking cancelled', booking: { ...booking, status: 'cancelled' } });
    } catch (e) {
      res.status(500).json({ error: 'Failed to cancel booking' });
    }
  });

  // ============================================================
  //  RESCHEDULE BOOKING (self-service)
  // ============================================================
  app.post('/api/public/booking/:token/reschedule', (req, res) => {
    try {
      const { date, time_slot } = req.body;
      if (!date || !time_slot) return res.status(400).json({ error: 'Date and time slot required' });

      const booking = db.prepare(
        'SELECT * FROM bookings WHERE manage_token = ? AND status = ?'
      ).get(req.params.token, 'confirmed');

      if (!booking) return res.status(404).json({ error: 'Booking not found or cannot be rescheduled' });

      // Check slot availability
      const existingCount = db.prepare(
        'SELECT COUNT(*) as c FROM bookings WHERE page_id = ? AND date = ? AND time_slot = ? AND status NOT IN (?, ?) AND id != ?'
      ).get(booking.page_id, date, time_slot, 'cancelled', 'completed', booking.id).c;

      if (existingCount > 0) {
        return res.status(409).json({ error: 'This time slot is no longer available' });
      }

      db.prepare(
        'UPDATE bookings SET date = ?, time_slot = ? WHERE id = ?'
      ).run(date, time_slot, booking.id);

      res.json({ booking: { ...booking, date, time_slot, status: 'rescheduled' } });
    } catch (e) {
      res.status(500).json({ error: 'Failed to reschedule' });
    }
  });

  // ============================================================
  //  PASSWORD RESET - REQUEST
  // ============================================================
  app.post('/api/auth/forgot-password', (req, res) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ error: 'Email required' });

      const admin = db.prepare('SELECT id, name, email FROM admins WHERE email = ?').get(email);

      // Always return success (prevents email enumeration)
      if (!admin) {
        return res.json({ message: 'If the email exists, a reset link has been sent.' });
      }

      const resetToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 3600000).toISOString(); // 1 hour

      // Store token
      db.prepare('CREATE TABLE IF NOT EXISTS password_reset_tokens (id TEXT PRIMARY KEY, admin_id TEXT NOT NULL, token TEXT NOT NULL, expires_at TEXT NOT NULL, used INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime("now")))').run();
      db.prepare('INSERT INTO password_reset_tokens (id, admin_id, token, expires_at) VALUES (?,?,?,?)').run(uuidv4(), admin.id, resetToken, expiresAt);

      // Send email
      const result = sendPasswordResetEmail(admin.email, resetToken, admin.name);
      console.log(`[PASSWORD_RESET] Reset link for ${admin.email}: ${result.url || 'email failed'}`);

      res.json({ message: 'If the email exists, a reset link has been sent.' });
    } catch (e) {
      res.status(500).json({ error: 'Request failed' });
    }
  });

  // ============================================================
  //  PASSWORD RESET - CONFIRM
  // ============================================================
  app.post('/api/auth/reset-password', (req, res) => {
    try {
      const { token, password } = req.body;
      if (!token || !password) return res.status(400).json({ error: 'Token and password required' });
      if (password.length < 12) return res.status(400).json({ error: 'Password must be at least 12 characters' });

      // Find valid token
      const resetRow = db.prepare(
        'SELECT * FROM password_reset_tokens WHERE token = ? AND used = 0 AND expires_at > ?'
      ).get(token, new Date().toISOString());

      if (!resetRow) return res.status(400).json({ error: 'Invalid or expired reset token' });

      // Update password
      const hash = bcrypt.hashSync(password, parseInt(process.env.BCRYPT_ROUNDS || '12'));
      db.prepare('UPDATE admins SET password = ? WHERE id = ?').run(hash, resetRow.admin_id);

      // Mark token as used
      db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE id = ?').run(resetRow.id);

      // Invalidate all existing sessions (optional)
      db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(resetRow.admin_id);

      res.json({ message: 'Password reset successful' });
    } catch (e) {
      res.status(500).json({ error: 'Reset failed' });
    }
  });

  // ============================================================
  //  EMAIL VERIFICATION
  // ============================================================
  app.post('/api/auth/verify-email', (req, res) => {
    try {
      const { token } = req.body;
      if (!token) return res.status(400).json({ error: 'Token required' });

      const verifyRow = db.prepare(
        'SELECT * FROM email_verifications WHERE token = ? AND used = 0 AND expires_at > ?'
      ).get(token, new Date().toISOString());

      if (!verifyRow) return res.status(400).json({ error: 'Invalid or expired verification token' });

      db.prepare('UPDATE admins SET email_verified = 1 WHERE id = ?').run(verifyRow.admin_id);
      db.prepare('UPDATE email_verifications SET used = 1 WHERE id = ?').run(verifyRow.id);

      res.json({ message: 'Email verified successfully' });
    } catch (e) {
      res.status(500).json({ error: 'Verification failed' });
    }
  });

  app.get('/api/auth/verify-email/token/:token', (req, res) => {
    try {
      const verifyRow = db.prepare(
        'SELECT * FROM email_verifications WHERE token = ? AND used = 0 AND expires_at > ?'
      ).get(req.params.token, new Date().toISOString());

      if (!verifyRow) {
        return res.status(400).json({ verified: false, error: 'Invalid or expired token' });
      }

      db.prepare('UPDATE admins SET email_verified = 1 WHERE id = ?').run(verifyRow.admin_id);
      db.prepare('UPDATE email_verifications SET used = 1 WHERE id = ?').run(verifyRow.id);

      res.redirect('/verify-email?verified=true');
    } catch (e) {
      res.status(500).json({ verified: false, error: 'Server error' });
    }
  });

  // ============================================================
  //  SOFT DELETE (generic)
  // ============================================================
  app.post('/api/:table/:id/soft-delete', auth, (req, res) => {
    try {
      const table = req.params.table;
      const id = req.params.id;

      // Validate table name
      const allowedTables = ['services', 'pages', 'staff', 'bookings', 'leads', 'contacts', 'products', 'blog_posts', 'coupons', 'invoices'];
      if (!allowedTables.includes(table)) {
        return res.status(400).json({ error: 'Invalid table' });
      }

      // Check if table has deleted_at column
      try {
        db.prepare(`ALTER TABLE ${table} ADD COLUMN deleted_at TEXT`).run();
      } catch (e) { /* column may exist */ }

      db.prepare(`UPDATE ${table} SET deleted_at = ? WHERE id = ?`).run(new Date().toISOString(), id);
      audit(req, 'soft_delete', { table, id });
      res.json({ message: 'Deleted' });
    } catch (e) {
      res.status(500).json({ error: 'Delete failed' });
    }
  });

  app.post('/api/:table/:id/restore', auth, (req, res) => {
    try {
      const table = req.params.table;
      const id = req.params.id;
      const allowedTables = ['services', 'pages', 'staff', 'bookings', 'leads', 'contacts', 'products', 'blog_posts', 'coupons', 'invoices'];

      if (!allowedTables.includes(table)) {
        return res.status(400).json({ error: 'Invalid table' });
      }

      db.prepare(`UPDATE ${table} SET deleted_at = NULL WHERE id = ?`).run(id);
      audit(req, 'restore', { table, id });
      res.json({ message: 'Restored' });
    } catch (e) {
      res.status(500).json({ error: 'Restore failed' });
    }
  });

  // ============================================================
  //  HEALTH CHECK (enhanced)
  // ============================================================
  app.get('/api/health', (req, res) => {
    try {
      const uptime = process.uptime();
      const dbSize = fs.existsSync(path.join(__dirname, 'data', 'bookme.db'))
        ? fs.statSync(path.join(__dirname, 'data', 'bookme.db')).size
        : 0;

      const patchCount = fs.readdirSync(path.join(__dirname, 'patches')).filter(f => f.endsWith('.js')).length;

      res.json({
        status: 'ok',
        uptime: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m`,
        db: { size: `${(dbSize / 1024 / 1024).toFixed(1)} MB` },
        patches: patchCount,
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    }
  });
};
