const { schemas, validate } = require('../utils/schemas');

function validateRequest(schemaName, source = 'body') {
  return (req, res, next) => {
    const data = source === 'body' ? req.body : source === 'query' ? req.query : req.params;
    const result = validate(schemaName, data);

    if (!result.valid) {
      return res.status(400).json({ error: 'Validation failed', details: result.errors });
    }

    if (source === 'body') req.body = result.data;
    else if (source === 'query') req.query = result.data;
    else req.params = result.data;

    next();
  };
}

function validateBody(schemaName) {
  return validateRequest(schemaName, 'body');
}

function validateQuery(schemaName) {
  return validateRequest(schemaName, 'query');
}

function validateParams(schemaName) {
  return validateRequest(schemaName, 'params');
}

module.exports = { validateRequest, validateBody, validateQuery, validateParams };
