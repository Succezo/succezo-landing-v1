// ============================================================
//  CORRELATION ID MIDDLEWARE
//  Generates unique request IDs for tracing across services
// ============================================================

const crypto = require('crypto');

function generateCorrelationId() {
  return crypto.randomBytes(8).toString('hex');
}

// Middleware to add correlation ID to every request
function correlationId(req, res, next) {
  // Use existing ID from header or generate new one
  const existingId = req.headers['x-correlation-id'];
  const correlationId = existingId || generateCorrelationId();

  // Attach to request
  req.correlationId = correlationId;

  // Add to response headers for client-side tracing
  res.setHeader('x-correlation-id', correlationId);

  next();
}

// Middleware to log all requests with correlation ID
function requestTracing(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const { logger } = require('./logging');
    logger.info({
      type: 'request',
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration,
      correlationId: req.correlationId,
      adminId: req.user?.id || 'anonymous',
      ip: req.ip,
    });
  });

  next();
}

module.exports = {
  correlationId,
  requestTracing,
};
