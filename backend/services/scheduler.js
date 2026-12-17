const { db } = require('../config/database');

const jobTypes = new Map();

function registerJobType(name, handler) {
  jobTypes.set(name, handler);
}

async function scheduleJob(type, payload, options = {}) {
  const handler = jobTypes.get(type);
  if (!handler) throw new Error(`Unknown job type: ${type}`);

  const job = {
    type,
    payload,
    status: 'scheduled',
    options: {
      runAt: options.runAt || null,
      cron: options.cron || null,
      retries: options.retries || 3,
      timeout: options.timeout || 300000,
      priority: options.priority || 5,
    },
    attempts: 0,
    created_at: new Date().toISOString(),
  };

  const result = await db.run(
    'INSERT INTO scheduled_jobs (type, payload, status, run_at, cron, retries, timeout, priority, attempts) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [type, JSON.stringify(payload), 'scheduled', job.options.runAt, job.options.cron, job.options.retries, job.options.timeout, job.options.priority, 0]
  );

  job.id = result.lastInsertRowid;
  return job;
}

async function cancelJob(jobId) {
  return db.run('UPDATE scheduled_jobs SET status = ? WHERE id = ?', ['cancelled', jobId]);
}

async function getJobStatus(jobId) {
  const job = await db.get('SELECT * FROM scheduled_jobs WHERE id = ?', [jobId]);
  return job || null;
}

module.exports = { registerJobType, scheduleJob, cancelJob, getJobStatus };
