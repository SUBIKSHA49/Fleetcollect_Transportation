/**
 * Material conversion factors and exact decimal calculation utilities.
 * Uses integer-scaled decimal arithmetic so intermediate values are never
 * rounded prematurely and IEEE-754 floating-point drift is eliminated.
 */

const MATERIAL_DEFINITIONS = [
  { key: 'imfs', label: 'IMFS', factor: 0.38, factorDisplay: '0.38' },
  { key: 'beer', label: 'BEER', factor: 0.25, factorDisplay: '0.250' },
  { key: 'ifl', label: 'IFL', factor: 0.45, factorDisplay: '0.450' },
  { key: 'wine', label: 'WINE', factor: 0.38, factorDisplay: '0.38' },
  { key: 'scrap', label: 'SCRAP', factor: 1, factorDisplay: '1' },
];

const CONVERSION_FACTORS = {
  imfs: 0.38,
  beer: 0.25,
  ifl: 0.45,
  wine: 0.38,
  scrap: 1,
};

// Starting route reference coordinates: Coimbatore City Center
const COIMBATORE_COORDS = {
  lat: 11.0168,
  lng: 76.9558,
  name: 'Coimbatore',
};

/**
 * Calculates Haversine distance from Coimbatore in kilometers.
 * Returns null if lat/lng are not provided.
 */
function calculateDistanceFromCoimbatore(lat, lng) {
  if (
    lat === null ||
    lat === undefined ||
    lng === null ||
    lng === undefined ||
    lat === '' ||
    lng === ''
  ) {
    return null;
  }
  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
    return null;
  }

  const R = 6371; // Earth's radius in km
  const dLat = ((latNum - COIMBATORE_COORDS.lat) * Math.PI) / 180;
  const dLng = ((lngNum - COIMBATORE_COORDS.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((COIMBATORE_COORDS.lat * Math.PI) / 180) *
      Math.cos((latNum * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Number(distance.toFixed(2));
}

function decimalParts(value) {
  const str = String(value ?? '').trim();
  if (!str || Number.isNaN(Number(str))) {
    return { intVal: 0n, decimals: 0 };
  }
  const normalized = Number(str).toString();
  if (normalized.includes('e') || normalized.includes('E')) {
    const fixed = Number(str).toFixed(10).replace(/\.?0+$/, '');
    return decimalParts(fixed);
  }
  const negative = normalized.startsWith('-');
  const unsigned = negative ? normalized.slice(1) : normalized;
  const [whole, frac = ''] = unsigned.split('.');
  const digits = (whole + frac).replace(/^0+(?=\d)/, '') || '0';
  const intVal = BigInt(digits) * (negative ? -1n : 1n);
  return { intVal, decimals: frac.length };
}

function exactMultiply(a, b) {
  const pa = decimalParts(a);
  const pb = decimalParts(b);
  const product = pa.intVal * pb.intVal;
  const totalDecimals = pa.decimals + pb.decimals;
  return scaledBigIntToNumber(product, totalDecimals);
}

function exactSum(values) {
  const parts = values.map(decimalParts);
  const maxDecimals = parts.reduce((max, p) => Math.max(max, p.decimals), 0);
  let sum = 0n;
  for (const p of parts) {
    const scale = 10n ** BigInt(maxDecimals - p.decimals);
    sum += p.intVal * scale;
  }
  return scaledBigIntToNumber(sum, maxDecimals);
}

function scaledBigIntToNumber(bigIntVal, decimals) {
  if (decimals === 0) return Number(bigIntVal);
  const negative = bigIntVal < 0n;
  const absStr = (negative ? -bigIntVal : bigIntVal).toString().padStart(decimals + 1, '0');
  const splitIdx = absStr.length - decimals;
  const whole = absStr.slice(0, splitIdx);
  const frac = absStr.slice(splitIdx).replace(/0+$/, '');
  const resultStr = `${negative ? '-' : ''}${whole}${frac ? '.' + frac : ''}`;
  return Number(resultStr);
}

function parseNonNegativeNumber(value, fieldName) {
  if (value === '' || value === null || value === undefined) {
    return 0;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`${fieldName} must be a valid non-negative number.`);
  }
  return num;
}

function calculateMaterials(input = {}) {
  const imfsActual = parseNonNegativeNumber(input.imfsActual ?? input.imfs, 'IMFS quantity');
  const beerActual = parseNonNegativeNumber(input.beerActual ?? input.beer, 'BEER quantity');
  const iflActual = parseNonNegativeNumber(input.iflActual ?? input.ifl, 'IFL quantity');
  const wineActual = parseNonNegativeNumber(input.wineActual ?? input.wine, 'WINE quantity');
  const scrapActual = parseNonNegativeNumber(input.scrapActual ?? input.scrap, 'SCRAP quantity');

  const imfsCalculated = exactMultiply(imfsActual, CONVERSION_FACTORS.imfs);
  const beerCalculated = exactMultiply(beerActual, CONVERSION_FACTORS.beer);
  const iflCalculated = exactMultiply(iflActual, CONVERSION_FACTORS.ifl);
  const wineCalculated = exactMultiply(wineActual, CONVERSION_FACTORS.wine);
  const scrapCalculated = exactMultiply(scrapActual, CONVERSION_FACTORS.scrap);

  const totalActualCollection = exactSum([
    imfsActual,
    beerActual,
    iflActual,
    wineActual,
    scrapActual,
  ]);

  const totalCalculatedCollectionKg = exactSum([
    imfsCalculated,
    beerCalculated,
    iflCalculated,
    wineCalculated,
    scrapCalculated,
  ]);

  return {
    imfsActual,
    imfsCalculated,
    beerActual,
    beerCalculated,
    iflActual,
    iflCalculated,
    wineActual,
    wineCalculated,
    scrapActual,
    scrapCalculated,
    totalActualCollection,
    totalCalculatedCollectionKg,
  };
}

function calculateTripExpenses(input = {}) {
  const rentForVehicle = parseNonNegativeNumber(input.rentForVehicle, 'Rent for vehicle');
  const driverSalary = parseNonNegativeNumber(input.driverSalary, 'Driver salary');
  const loader1Salary = parseNonNegativeNumber(input.loader1Salary, 'Loader 1 salary');
  const loader2Salary = parseNonNegativeNumber(input.loader2Salary, 'Loader 2 salary');

  const startingKm = parseNonNegativeNumber(input.startingKm, 'Starting KM');
  const endingKm = parseNonNegativeNumber(input.endingKm, 'Ending KM');
  const perKmRate = parseNonNegativeNumber(input.perKmRate, 'Per KM rate');

  if (endingKm > 0 && endingKm < startingKm) {
    throw new Error('Ending KM cannot be less than Starting KM.');
  }

  const totalLaborRentExpense = exactSum([
    rentForVehicle,
    driverSalary,
    loader1Salary,
    loader2Salary,
  ]);

  const totalKm = endingKm >= startingKm ? exactSum([endingKm, -startingKm]) : 0;
  const totalKmExpense = exactMultiply(totalKm, perKmRate);
  const totalExpense = exactSum([totalLaborRentExpense, totalKmExpense]);

  return {
    rentForVehicle,
    driverSalary,
    loader1Salary,
    loader2Salary,
    totalLaborRentExpense,
    startingKm,
    endingKm,
    totalKm,
    perKmRate,
    totalKmExpense,
    totalExpense,
  };
}

module.exports = {
  MATERIAL_DEFINITIONS,
  CONVERSION_FACTORS,
  COIMBATORE_COORDS,
  calculateDistanceFromCoimbatore,
  exactMultiply,
  exactSum,
  calculateMaterials,
  calculateTripExpenses,
};
