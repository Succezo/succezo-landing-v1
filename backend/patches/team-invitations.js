// ============================================================
//  TEAM INVITATION SYSTEM
//  Email-based invitations for team members
// ============================================================

module.exports.schema = `
  CREATE TABLE IF NOT EXISTS team_invitations (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    name TEXT DEFAULT '',
    role TEXT DEFAULT 'viewer',
    token TEXT UNIQUE NOT NULL,
    invited_by TEXT NOT NULL,
    page_id TEXT,
    expires_at TEXT NOT NULL,
    accepted INTEGER DEFAULT 0,
    accepted_at TEXT,
    user_id TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )
`;

module.exports.seed = function(db) {
  try {
    db.exec("DELETE FROM team_invitations WHERE expires_at < datetime('now')");
  } catch(e) { /* ignore */ }
};

const express = require('express');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');

module.exports.init = function initTeamInvitations(app, db, auth, audit, uuidv4) {

  // ── Generate invite token ────────────────────────────────────
  function generateInviteToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  // ── Send invitation email ───────────────────────────────────
  function sendInviteEmail(toEmail, token, invitedBy, businessName) {
    try {
      const acceptUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/invite/accept?token=${token}`;
      const subject = `You're invited to join ${businessName || 'BookMe'}`;
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333;">You've Been Invited!</h2>
          <p>Hi there,</p>
          <p><strong>${invitedBy}</strong> has invited you to join <strong>${businessName || 'BookMe'}</strong> as a team member.</p>
          <p>Click the button below to accept the invitation and set up your account:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${acceptUrl}" style="background-color: #3b82f6; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">Accept Invitation</a>
          </div>
          <p style="color: #666; font-size: 12px;">This link expires in 7 days. If you didn't expect this invitation, you can safely ignore this email.</p>
        </div>
      `;

      // Send via nodemailer if configured
      if (process.env.SMTP_HOST) {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || '587'),
          auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
          secure: false,
        });
        transporter.sendMail({
          from: process.env.EMAIL_FROM || 'noreply@bookme.local',
          to: toEmail,
          subject,
          html,
        }).catch(() => {});
      }

      return { success: true, url: acceptUrl };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  // ============================================================
  //  CREATE INVITATION
  // ============================================================
  app.post('/api/team/invite', auth, (req, res) => {
    try {
      const { email, name, role, pageId } = req.body;
      if (!email) return res.status(400).json({ error: 'Email is required' });

      // Validate role
      const allowedRoles = ['admin', 'manager', 'agent', 'viewer'];
      const inviteRole = role && allowedRoles.includes(role) ? role : 'viewer';

      // Check if user already exists
      const existing = db.prepare('SELECT id FROM admins WHERE email = ?').get(email);
      if (existing) {
        return res.status(409).json({ error: 'User with this email already exists' });
      }

      // Check for pending invite
      const pending = db.prepare(
        'SELECT id FROM team_invitations WHERE email = ? AND accepted = 0 AND expires_at > ?'
      ).get(email, new Date().toISOString());
      if (pending) {
        return res.status(409).json({ error: 'Invitation already sent to this email' });
      }

      const token = generateInviteToken();
      const id = uuidv4();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days

      db.prepare(
        'INSERT INTO team_invitations (id, email, name, role, token, invited_by, page_id, expires_at, accepted) VALUES (?,?,?,?,?,?,?,?,?)'
      ).run(id, email, name || '', inviteRole, token, req.user.id, pageId || null, expiresAt, 0);

      // Send invitation email
      const businessName = db.prepare("SELECT value FROM settings WHERE key = 'site_name'").get()?.value || 'BookMe';
      const inviter = db.prepare('SELECT name FROM admins WHERE id = ?').get(req.user.id)?.name || 'Someone';
      sendInviteEmail(email, token, inviter, businessName);

      audit(req, 'team_invite', { email, role: inviteRole });
      res.json({ message: 'Invitation sent successfully', token, expiresAt });
    } catch (e) {
      res.status(500).json({ error: 'Failed to send invitation' });
    }
  });

  // ============================================================
  //  LIST INVITATIONS
  // ============================================================
  app.get('/api/team/invitations', auth, (req, res) => {
    try {
      const invitations = db.prepare(
        'SELECT ti.*, a.name as invited_by_name FROM team_invitations ti LEFT JOIN admins a ON ti.invited_by = a.id ORDER BY ti.created_at DESC'
      ).all();
      res.json(invitations);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch invitations' });
    }
  });

  // ============================================================
  //  REVOKE INVITATION
  // ============================================================
  app.delete('/api/team/invitations/:id', auth, (req, res) => {
    try {
      const invite = db.prepare('SELECT * FROM team_invitations WHERE id = ?').get(req.params.id);
      if (!invite) return res.status(404).json({ error: 'Invitation not found' });
      if (invite.accepted) return res.status(400).json({ error: 'Cannot revoke accepted invitation' });

      db.prepare('DELETE FROM team_invitations WHERE id = ?').run(req.params.id);
      audit(req, 'team_invite_revoke', { email: invite.email });
      res.json({ message: 'Invitation revoked' });
    } catch (e) {
      res.status(500).json({ error: 'Failed to revoke invitation' });
    }
  });

  // ============================================================
  //  RESEND INVITATION
  // ============================================================
  app.post('/api/team/invitations/:id/resend', auth, (req, res) => {
    try {
      const invite = db.prepare('SELECT * FROM team_invitations WHERE id = ?').get(req.params.id);
      if (!invite) return res.status(404).json({ error: 'Invitation not found' });
      if (invite.accepted) return res.status(400).json({ error: 'Cannot resend accepted invitation' });

      // Extend expiry
      const newExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      db.prepare('UPDATE team_invitations SET expires_at = ? WHERE id = ?').run(newExpiry, req.params.id);

      // Resend email
      const businessName = db.prepare("SELECT value FROM settings WHERE key = 'site_name'").get()?.value || 'BookMe';
      const inviter = db.prepare('SELECT name FROM admins WHERE id = ?').get(req.user.id)?.name || 'Someone';
      sendInviteEmail(invite.email, invite.token, inviter, businessName);

      audit(req, 'team_invite_resend', { email: invite.email });
      res.json({ message: 'Invitation resent', expiresAt: newExpiry });
    } catch (e) {
      res.status(500).json({ error: 'Failed to resend invitation' });
    }
  });

  // ============================================================
  //  ACCEPT INVITATION (frontend calls this after password setup)
  // ============================================================
  app.post('/api/team/invitations/accept', (req, res) => {
    try {
      const { token, password } = req.body;
      if (!token) return res.status(400).json({ error: 'Token required' });
      if (!password || password.length < 12) return res.status(400).json({ error: 'Password must be at least 12 characters' });

      const invite = db.prepare(
        'SELECT * FROM team_invitations WHERE token = ? AND accepted = 0 AND expires_at > ?'
      ).get(token, new Date().toISOString());

      if (!invite) return res.status(400).json({ error: 'Invalid or expired invitation' });

      // Create user account
      const userId = uuidv4();
      const hash = bcrypt.hashSync(password, parseInt(process.env.BCRYPT_ROUNDS || '12'));
      db.prepare(
        'INSERT INTO admins (id, email, password, name, role, created_at) VALUES (?,?,?,?,?,?)'
      ).run(userId, invite.email, hash, invite.name || '', invite.role, new Date().toISOString());

      // Mark invitation as accepted
      db.prepare('UPDATE team_invitations SET accepted = 1, accepted_at = ?, user_id = ? WHERE id = ?')
        .run(new Date().toISOString(), userId, invite.id);

      res.json({ message: 'Account created successfully', email: invite.email });
    } catch (e) {
      res.status(500).json({ error: 'Failed to accept invitation' });
    }
  });

  // ============================================================
  //  VALIDATE INVITATION TOKEN (frontend checks on accept page)
  // ============================================================
  app.get('/api/team/invitations/:token/validate', (req, res) => {
    try {
      const invite = db.prepare(
        'SELECT * FROM team_invitations WHERE token = ? AND accepted = 0 AND expires_at > ?'
      ).get(req.params.token, new Date().toISOString());

      if (!invite) return res.status(404).json({ valid: false, error: 'Invalid or expired invitation' });

      res.json({ valid: true, email: invite.email, name: invite.name, role: invite.role });
    } catch (e) {
      res.status(500).json({ valid: false });
    }
  });

  // ============================================================
  //  CLEANUP EXPIRED INVITATIONS (run periodically)
  // ============================================================
  try {
    db.prepare('DELETE FROM team_invitations WHERE expires_at < ?').run(new Date().toISOString());
  } catch (e) { /* ignore */ }
};
