const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { config } = require('../config/env');

function hashPassword(password) {
  return bcrypt.hashSync(password, config.BCRYPT_ROUNDS || 12);
}

function comparePassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

function generateToken(userId, type = 'access') {
  const secret = type === 'refresh' ? config.REFRESH_TOKEN_SECRET : config.JWT_SECRET;
  const expiry = type === 'refresh' ? config.REFRESH_TOKEN_EXPIRY : config.JWT_EXPIRY;
  return jwt.sign({ userId, type }, secret, { expiresIn: expiry });
}

function verifyToken(token, type = 'access') {
  const secret = type === 'refresh' ? config.REFRESH_TOKEN_SECRET : config.JWT_SECRET;
  const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  // Server-issued admin sessions use id, utility-issued sessions use userId.
  if (decoded.purpose || (decoded.type || 'access') !== type || !(decoded.userId || decoded.id)) {
    throw new Error('Invalid token purpose');
  }
  decoded.userId ??= decoded.id;
  return decoded;
}

function generatePasswordResetToken(email) {
  return jwt.sign({ email, purpose: 'password_reset' }, config.JWT_SECRET, { expiresIn: '1h' });
}

function generateEmailVerificationToken(userId) {
  return jwt.sign({ userId, purpose: 'email_verification' }, config.JWT_SECRET, { expiresIn: '7d' });
}

function generateApiKey() {
  return 'bookme_' + require('node:crypto').randomBytes(24).toString('hex');
}

module.exports = {
  hashPassword, comparePassword, generateToken, verifyToken,
  generatePasswordResetToken, generateEmailVerificationToken, generateApiKey,
};
