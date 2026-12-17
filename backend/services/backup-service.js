// ============================================================
//  BACKUP AUTOMATION SERVICE
//  Scheduled database backups with retention policy
// ============================================================

const fs = require('fs');
const path = require('path');
const cron = require('node-cron');
const crypto = require('crypto');

module.exports = function initBackupService(db, options = {}) {
  const BACKUP_DIR = options.dir || path.join(__dirname, '..', 'backups');
  const RETENTION_DAYS = options.retention || 7;
  const SCHEDULE = options.schedule || '0 2 * * *'; // Daily at 2 AM

  // Ensure backup directory exists
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }

  /**
   * Perform a backup
   * @returns {Object} backup metadata
   */
  function createBackup() {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = `bookme-backup-${timestamp}.db`;
      const filepath = path.join(BACKUP_DIR, filename);

      // Get DB path
      const dbPath = options.dbPath || path.join(__dirname, '..', 'data', 'bookme.db');

      // Copy database file (SQLite supports hot backups when WAL is enabled)
      if (fs.existsSync(dbPath)) {
        // Checkpoint WAL before backup
        try { db.pragma('wal_checkpoint(TRUNCATE)'); } catch (e) { /* ignore */ }

        fs.copyFileSync(dbPath, filepath);

        const stats = fs.statSync(filepath);
        const hash = crypto.createHash('sha256');
        const data = fs.readFileSync(filepath);
        hash.update(data);

        const backup = {
          filename,
          path: filepath,
          size: stats.size,
          sizeHuman: (stats.size / 1024 / 1024).toFixed(2) + ' MB',
          sha256: hash.digest('hex'),
          timestamp,
          createdAt: new Date().toISOString(),
        };

        // Store backup metadata in database
        try {
          db.prepare(
            'CREATE TABLE IF NOT EXISTS backups (id TEXT PRIMARY KEY, filename TEXT, size INTEGER, sha256 TEXT, status TEXT DEFAULT "completed", created_at TEXT DEFAULT (datetime("now")))'
          ).run();
          db.prepare('INSERT INTO backups (id, filename, size, sha256) VALUES (?,?,?,?)')
            .run(crypto.randomBytes(8).toString('hex'), filename, stats.size, backup.sha256);
        } catch (e) { /* ignore */ }

        console.log(`[BACKUP] Created: ${filename} (${backup.sizeHuman})`);
        cleanupOldBackups();
        return backup;
      }
    } catch (e) {
      console.error('[BACKUP] Failed:', e.message);
    }
    return null;
  }

  /**
   * Restore from a backup file
   */
  function restoreBackup(backupFile) {
    try {
      const dbPath = options.dbPath || path.join(__dirname, '..', 'data', 'bookme.db');
      const backupPath = path.join(BACKUP_DIR, backupFile);

      if (!fs.existsSync(backupPath)) {
        return { success: false, error: 'Backup file not found' };
      }

      // Verify SHA256 if metadata exists
      const meta = db.prepare('SELECT * FROM backups WHERE filename = ?').get(backupFile);
      if (meta) {
        const hash = crypto.createHash('sha256');
        hash.update(fs.readFileSync(backupPath));
        if (hash.digest('hex') !== meta.sha256) {
          return { success: false, error: 'Backup integrity check failed' };
        }
      }

      // Stop connections, restore, restart
      fs.copyFileSync(backupPath, dbPath);
      return { success: true, message: 'Backup restored. Please restart the server.' };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  /**
   * List all available backups
   */
  function listBackups() {
    try {
      const backups = db.prepare('SELECT * FROM backups ORDER BY created_at DESC').all();
      return backups.map(b => ({
        ...b,
        sizeHuman: (b.size / 1024 / 1024).toFixed(2) + ' MB',
      }));
    } catch (e) {
      // Fallback to filesystem
      return fs.readdirSync(BACKUP_DIR)
        .filter(f => f.endsWith('.db'))
        .map(f => {
          const stats = fs.statSync(path.join(BACKUP_DIR, f));
          return { filename: f, size: stats.size, sizeHuman: (stats.size / 1024 / 1024).toFixed(2) + ' MB', createdAt: stats.mtime.toISOString() };
        });
    }
  }

  /**
   * Delete old backups beyond retention period
   */
  function cleanupOldBackups() {
    try {
      const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
      const files = fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith('.db'));

      files.forEach(file => {
        const stats = fs.statSync(path.join(BACKUP_DIR, file));
        if (new Date(stats.mtime) < cutoff) {
          fs.unlinkSync(path.join(BACKUP_DIR, file));
          console.log(`[BACKUP] Deleted old backup: ${file}`);
        }
      });

      // Clean database metadata too
      try {
        db.prepare('DELETE FROM backups WHERE created_at < ?').run(cutoff.toISOString());
      } catch (e) { /* ignore */ }
    } catch (e) {
      console.error('[BACKUP] Cleanup error:', e.message);
    }
  }

  // Start scheduled backup
  const job = cron.schedule(SCHEDULE, () => {
    createBackup();
  }, { timezone: options.timezone || 'UTC' });

  // Create initial backup on startup
  setTimeout(() => createBackup(), 5000);

  return {
    createBackup,
    restoreBackup,
    listBackups,
    cleanupOldBackups,
    stop: () => job.stop(),
  };
};
