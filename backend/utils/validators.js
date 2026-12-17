function isValidEmail(email) {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
  if (!phone) return false;
  return /^\+?[\d\s-()]{7,15}$/.test(phone);
}

function isValidUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function isStrongPassword(password, minLength = 8) {
  if (!password || password.length < minLength) return false;
  if (!/[A-Z]/.test(password)) return false;
  if (!/[a-z]/.test(password)) return false;
  if (!/[0-9]/.test(password)) return false;
  return true;
}

function sanitizeHtml(html) {
  if (!html) return '';
  return html
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function isValidDate(dateString) {
  if (!dateString) return false;
  const d = new Date(dateString);
  return d instanceof Date && !isNaN(d);
}

function validateRequired(data, fields) {
  const errors = {};
  fields.forEach(field => {
    if (!data[field] && data[field] !== 0 && data[field] !== false) {
      errors[field] = `${field} is required`;
    }
  });
  return { valid: Object.keys(errors).length === 0, errors };
}

module.exports = {
  isValidEmail, isValidPhone, isValidUrl, isStrongPassword,
  sanitizeHtml, isValidDate, validateRequired,
};
