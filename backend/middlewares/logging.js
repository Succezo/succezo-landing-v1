// ============================================================
//  STRUCTURED LOGGING (Pino)
//  JSON-formatted logs with timestamps, levels, correlation IDs
// ============================================================

const pino = require('pino');

// Main application logger
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  formatter: (log) => {
    return {
      timestamp: new Date().toISOString(),
      level: log.level,
      message: log.msg,
      ...(log.data || {}),
    };
  },
});

// Separate loggers for different concerns
const httpLogger = pino({
  level: 'info',
  name: 'http',
});

const dbLogger = pino({
  level: process.env.LOG_DB || 'warn',
  name: 'database',
});

const auditLogger = pino({
  level: 'info',
  name: 'audit',
});

const errorLogger = pino({
  level: 'error',
  name: 'errors',
});

// HTTP request logging middleware
function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    httpLogger.info({
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: Date.now() - start,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      adminId: req.user?.id || 'anonymous',
      correlationId: req.correlationId,
    });
  });
  next();
}

// Error logging helper
function logError(error, context = {}) {
  errorLogger.error({
    message: error.message,
    stack: error.stack,
    name: error.name,
    ...context,
  });
}

module.exports = {
  logger,
  httpLogger,
  dbLogger,
  auditLogger,
  errorLogger,
  requestLogger,
  logError,
};
