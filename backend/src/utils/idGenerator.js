const crypto = require('crypto');

function formatDateCompact(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  const validDate = Number.isNaN(d.getTime()) ? new Date() : d;
  const year = validDate.getFullYear();
  const month = String(validDate.getMonth() + 1).padStart(2, '0');
  const day = String(validDate.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

function randomToken(length = 6) {
  return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length).toUpperCase();
}

function generateUserId() {
  return `USR-${formatDateCompact()}-${randomToken(6)}`;
}

function generateVehicleRecordId(dateInput) {
  return `VEH-${formatDateCompact(dateInput)}-${randomToken(6)}`;
}

function generateCollectionId(dateInput) {
  return `COL-${formatDateCompact(dateInput)}-${randomToken(6)}`;
}

module.exports = {
  generateUserId,
  generateVehicleRecordId,
  generateCollectionId,
};

