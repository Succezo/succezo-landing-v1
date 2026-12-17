const fs = require('fs');
const path = require('path');
const { db } = require('../config/database');

const migrations = [
  '001_initial.js',
  '002_crm.js',
  '003_social.js',
  '004_ecommerce.js',
  '005_seo.js',
  '006_industry.js',
  '007_pharma.js',
  '008_analytics.js',
  '009_advanced.js',
  '010_security.js',
];

async function runMigrations(database, config) {
  try {
    if (!database) throw new Error('Database not initialized');

    database.run(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        run_at TEXT DEFAULT (datetime('now'))
      )
    `);

    const executed = database.all('SELECT name FROM _migrations');
    const executedNames = new Set(executed.map(m => m.name));

    for (const migration of migrations) {
      if (executedNames.has(migration)) continue;

      const filePath = path.join(__dirname, migration);
      const sql = fs.readFileSync(filePath, 'utf8');

      try {
        database.run('BEGIN TRANSACTION');
        database.run(sql);
        database.run('INSERT INTO _migrations (name) VALUES (?)', [migration]);
        database.run('COMMIT');
        console.log(`✓ Migration ${migration} completed`);
      } catch (err) {
        database.run('ROLLBACK');
        console.error(`✗ Migration ${migration} failed:`, err.message);
        throw err;
      }
    }

    return { success: true, count: migrations.length };
  } catch (err) {
    console.error('Migration runner failed:', err.message);
    return { success: false, error: err.message };
  }
}

module.exports = { runMigrations, migrations };
