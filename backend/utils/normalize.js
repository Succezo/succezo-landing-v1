function phone(str) {
  return str.replace(/\D/g, '');
}

function company(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/^(the|a|an|ltd|inc|corp|llc|co|company|limited|pvt|private)\s*/gi, '');
}

function email(str) {
  if (!str) return '';
  return str.toLowerCase().trim().split('@')[0];
}

function name(str) {
  if (!str) return '';
  return str.toLowerCase().trim().replace(/[^a-z\s]/g, '');
}

function address(str) {
  if (!str) return '';
  return str.toLowerCase().trim().replace(/\s+/g, ' ');
}

function url(str) {
  if (!str) return '';
  return str.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/$/, '');
}

function levenshtein(a, b) {
  a = String(a).toLowerCase();
  b = String(b).toLowerCase();
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
      }
    }
  }
  return matrix[b.length][a.length];
}

function jaroWinkler(a, b) {
  a = String(a).toLowerCase();
  b = String(b).toLowerCase();
  if (a === b) return 1.0;
  if (a.length === 0 || b.length === 0) return 0.0;

  const matchWindow = Math.floor(Math.max(a.length, b.length) / 2) - 1;
  const aMatches = new Array(a.length).fill(false);
  const bMatches = new Array(b.length).fill(false);

  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    const start = Math.max(0, i - matchWindow);
    const end = Math.min(i + matchWindow + 1, b.length);
    for (let j = start; j < end; j++) {
      if (bMatches[j] && a[i] === b[j]) {
        aMatches[i] = true;
        bMatches[j] = true;
        matches++;
        break;
      }
    }
  }

  if (matches === 0) return 0.0;

  let k = 0;
  let transpositions = 0;
  for (let i = 0; i < a.length; i++) {
    if (aMatches[i]) {
      while (!bMatches[k]) k++;
      if (a[i] !== b[k]) transpositions++;
      k++;
    }
  }

  const jaro = (matches / a.length + matches / b.length + (matches - transpositions / 2) / matches) / 3;
  const prefix = getCommonPrefix(a, b);
  const winkler = jaro + prefix * 0.1 * (1 - jaro);
  return Math.min(winkler, 1.0);
}

function getCommonPrefix(a, b) {
  let i = 0;
  const max = Math.min(4, a.length, b.length);
  while (i < max && a[i] === b[i]) i++;
  return i;
}

module.exports = {
  phone, company, email, name, address, url,
  levenshtein, jaroWinkler,
};
