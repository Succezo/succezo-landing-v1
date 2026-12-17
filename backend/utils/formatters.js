function formatCurrency(amount, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function formatDate(date, options = {}) {
  if (!date) return '';
  const d = new Date(date);
  const { format = 'short' } = options;
  switch (format) {
    case 'short': return d.toLocaleDateString();
    case 'long': return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    case 'iso': return d.toISOString();
    case 'time': return d.toLocaleTimeString();
    default: return d.toLocaleDateString();
  }
}

function formatDateTime(date) {
  if (!date) return '';
  return formatDate(date) + ' ' + formatTime(date);
}

function formatTime(date) {
  if (!date) return '';
  return new Date(date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function formatNumber(num, decimals = 2) {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(num);
}

function formatPercent(value, total) {
  if (total === 0) return '0%';
  return formatNumber((value / total) * 100, 1) + '%';
}

function formatPhone(phone) {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
}

function truncate(str, length = 100) {
  if (!str || str.length <= length) return str;
  return str.slice(0, length) + '...';
}

module.exports = {
  formatCurrency, formatDate, formatDateTime, formatTime,
  formatNumber, formatPercent, formatPhone, truncate,
};
