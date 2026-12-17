const { db } = require('../../config/database');

function query(sql, params = []) {
  return db.all(sql, params);
}

function get(sql, params = []) {
  return db.get(sql, params);
}

function run(sql, params = []) {
  return db.run(sql, params);
}

function transaction(callback) {
  db.run('BEGIN TRANSACTION');
  try {
    callback(run);
    db.run('COMMIT');
    return { success: true };
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
}

function bulkInsert(table, rows) {
  return transaction(() => {
    rows.forEach(row => {
      const columns = Object.keys(row).join(', ');
      const placeholders = Object.keys(row).map(() => '?').join(', ');
      run(`INSERT INTO ${table} (${columns}) VALUES (${placeholders})`, Object.values(row));
    });
  });
}

module.exports = { query, get, run, transaction, bulkInsert };
