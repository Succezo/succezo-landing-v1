// ============================================================
//  BACKUP MANAGEMENT API
// ============================================================

module.exports = function initBackupAPI(app, db, auth, audit) {
  const backupService = require('../services/backup-service');
  const path = require('path');
  const backup = backupService(db, { dbPath: db.name, dir: path.join(path.dirname(db.name), 'backups') });

  app.get('/api/admin/backups', auth, (req, res) => {
    try {
      res.json(backup.listBackups());
    } catch (e) {
      res.status(500).json({ error: 'Failed to list backups' });
    }
  });

  app.post('/api/admin/backups/create', auth, (req, res) => {
    try {
      const result = backup.createBackup();
      if (result) res.json({ message: 'Backup created', backup: result });
      else res.status(500).json({ error: 'Backup failed' });
    } catch (e) {
      res.status(500).json({ error: 'Backup failed' });
    }
  });

  app.post('/api/admin/backups/restore/:filename', auth, (req, res) => {
    try {
      const result = backup.restoreBackup(req.params.filename);
      if (result.success) res.json(result);
      else res.status(400).json(result);
    } catch (e) {
      res.status(500).json({ error: 'Restore failed' });
    }
  });

  app.delete('/api/admin/backups/:filename', auth, (req, res) => {
    try {
      const fs = require('fs');
      const path = require('path');
      const backupDir = path.join(__dirname, '..', 'backups');
      const filepath = path.join(backupDir, req.params.filename);
      if (!filepath.startsWith(backupDir) || !fs.existsSync(filepath)) {
        return res.status(404).json({ error: 'Backup not found' });
      }
      fs.unlinkSync(filepath);
      audit(req, 'backup_delete', { filename: req.params.filename });
      res.json({ message: 'Backup deleted' });
    } catch (e) {
      res.status(500).json({ error: 'Failed to delete backup' });
    }
  });
};
