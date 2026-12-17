function deepMerge(target, source) {
  if (!source) return target;
  if (!target) return JSON.parse(JSON.stringify(source));
  const result = { ...target };
  for (const key of Object.keys(source)) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(result[key] || {}, source[key]);
    } else {
      result[key] = source[key];
    }
  }
  return result;
}

function pick(source, fields) {
  const result = {};
  fields.forEach(field => {
    if (source[field] !== undefined) result[field] = source[field];
  });
  return result;
}

function omit(source, fields) {
  const result = { ...source };
  fields.forEach(field => delete result[field]);
  return result;
}

function renameKey(obj, from, to) {
  if (obj[from] !== undefined) {
    obj[to] = obj[from];
    delete obj[from];
  }
  return obj;
}

function flattenKeys(obj, prefix = '') {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenKeys(value, newKey));
    } else {
      result[newKey] = value;
    }
  }
  return result;
}

module.exports = { deepMerge, pick, omit, renameKey, flattenKeys };
