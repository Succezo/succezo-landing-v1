function logger(level, message, meta = {}) {
  const timestamp = new Date().toISOString();
  const entry = { timestamp, level, message, ...meta };
  if (process.env.NODE_ENV === 'development') {
    console.log(JSON.stringify(entry));
  } else {
    console.log(JSON.stringify(entry));
  }
  return entry;
}

function logError(error, meta = {}) {
  return logger('error', error.message || String(error), { stack: error.stack, ...meta });
}

function logInfo(message, meta = {}) {
  return logger('info', message, meta);
}

function logWarn(message, meta = {}) {
  return logger('warn', message, meta);
}

function logDebug(message, meta = {}) {
  if (process.env.NODE_ENV !== 'development') return null;
  return logger('debug', message, meta);
}

function paginate(results, { page = 1, limit = 20 } = {}) {
  const total = results.length;
  const start = (page - 1) * limit;
  const end = start + limit;
  return {
    data: results.slice(start, end),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function retry(fn, retries = 3, delay = 1000) {
  return fn().catch(err => {
    if (retries > 0) {
      return sleep(delay).then(() => retry(fn, retries - 1, delay * 2));
    }
    throw err;
  });
}

module.exports = { logger, logError, logInfo, logWarn, logDebug, paginate, asyncHandler, sleep, retry };
