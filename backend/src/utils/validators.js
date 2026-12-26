const GMAIL_REGEX = /^[a-z0-9](?:[a-z0-9.+_-]{0,62}[a-z0-9])?@gmail\.com$/i;
const INDIAN_MOBILE_REGEX = /^[6-9][0-9]{9}$/;

function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || trimmed.includes('..')) return false;
  return GMAIL_REGEX.test(trimmed);
}

function sanitizeMobile(value) {
  if (value === null || value === undefined) return '';
  let cleaned = String(value).replace(/[\s-]/g, '').trim();
  if (cleaned.startsWith('+91') && cleaned.length === 13) {
    cleaned = cleaned.slice(3);
  } else if (cleaned.startsWith('0') && cleaned.length === 11 && /^[6-9]/.test(cleaned.slice(1))) {
    cleaned = cleaned.slice(1);
  }
  return cleaned;
}

function isValidMobile(value) {
  const cleaned = sanitizeMobile(value);
  return INDIAN_MOBILE_REGEX.test(cleaned);
}

function getMonthKey(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    throw new Error('Invalid date provided.');
  }
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function formatMonthSheetName(monthKey) {
  const [yearStr, monthStr] = String(monthKey).split('-');
  const monthIndex = Number(monthStr) - 1;
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = names[monthIndex] || monthStr;
  return `${monthLabel} ${yearStr}`;
}

function formatDateISO(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

module.exports = {
  isValidEmail,
  sanitizeMobile,
  isValidMobile,
  getMonthKey,
  formatMonthSheetName,
  formatDateISO,
};
