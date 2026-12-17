const { config } = require('./env');

let db;

if (config.DB_TYPE === 'postgresql' || config.DB_TYPE === 'postgres') {
  db = require('./postgresql')(config);
} else if (config.DB_TYPE === 'mysql') {
  db = require('./mysql')(config);
} else {
  db = require('./sqlite')(config);
}

async function migrate() {
  const { runMigrations } = require('../migrations');
  await runMigrations(db, config);
}

module.exports = { db, migrate };
