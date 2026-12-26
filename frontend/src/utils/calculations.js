export const MATERIAL_CATEGORIES = [
  {
    key: 'imfs',
    label: 'IMFS',
    description: 'Indian Made Foreign Spirits',
    factor: 0.38,
    factorDisplay: '0.38',
  },
  {
    key: 'beer',
    label: 'BEER',
    description: 'Beer Bottles / Cases',
    factor: 0.25,
    factorDisplay: '0.250',
  },
  {
    key: 'ifl',
    label: 'IFL',
    description: 'Imported Foreign Liquor',
    factor: 0.45,
    factorDisplay: '0.450',
  },
  {
    key: 'wine',
    label: 'WINE',
    description: 'Wine Bottles / Cases',
    factor: 0.38,
    factorDisplay: '0.38',
  },
  {
    key: 'scrap',
    label: 'SCRAP',
    description: 'Scrap Material (Direct Weight)',
    factor: 1,
    factorDisplay: '1',
  },
];

// Reference starting point: Coimbatore
export const COIMBATORE_COORDS = {
  lat: 11.0168,
  lng: 76.9558,
  name: 'Coimbatore',
};

/**
 * Calculates Haversine distance in km from Coimbatore.
 * Returns null if lat/lng are missing.
 */
export function calculateDistanceFromCoimbatore(lat, lng) {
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
  return Number((R * c).toFixed(2));
}

/**
 * Sorts shops in ascending order based on distance from Coimbatore.
 */
export function sortShopsByCoimbatoreProximity(shops = []) {
  return [...shops].sort((a, b) => {
    const distA =
      a.distanceFromCoimbatore !== undefined && a.distanceFromCoimbatore !== null
        ? a.distanceFromCoimbatore
        : calculateDistanceFromCoimbatore(a.latitude, a.longitude);
    const distB =
      b.distanceFromCoimbatore !== undefined && b.distanceFromCoimbatore !== null
        ? b.distanceFromCoimbatore
        : calculateDistanceFromCoimbatore(b.latitude, b.longitude);

    if (distA !== null && distB !== null) return distA - distB;
    if (distA !== null && distB === null) return -1;
    if (distA === null && distB !== null) return 1;

    return new Date(a.createdDate || 0) - new Date(b.createdDate || 0);
  });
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

function scaledBigIntToNumber(bigIntVal, decimals) {
  if (decimals === 0) return Number(bigIntVal);
  const negative = bigIntVal < 0n;
  const absStr = (negative ? -bigIntVal : bigIntVal).toString().padStart(decimals + 1, '0');
  const splitIdx = absStr.length - decimals;
  const whole = absStr.slice(0, splitIdx);
  const frac = absStr.slice(splitIdx).replace(/0+$/, '');
  return Number(`${negative ? '-' : ''}${whole}${frac ? '.' + frac : ''}`);
}

export function exactMultiply(a, b) {
  const pa = decimalParts(a);
  const pb = decimalParts(b);
  return scaledBigIntToNumber(pa.intVal * pb.intVal, pa.decimals + pb.decimals);
}

export function exactSum(values) {
  const parts = values.map(decimalParts);
  const maxDecimals = parts.reduce((max, p) => Math.max(max, p.decimals), 0);
  let sum = 0n;
  for (const p of parts) {
    sum += p.intVal * 10n ** BigInt(maxDecimals - p.decimals);
  }
  return scaledBigIntToNumber(sum, maxDecimals);
}

export function computeMaterialSummary(inputs) {
  const rows = MATERIAL_CATEGORIES.map((cat) => {
    const raw = inputs[cat.key];
    const parsed = raw === '' || raw === null || raw === undefined ? 0 : Number(raw);
    const actual = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    const calculated = exactMultiply(actual, cat.factor);
    return {
      ...cat,
      rawValue: raw ?? '',
      actual,
      calculated,
    };
  });

  const totalActual = exactSum(rows.map((r) => r.actual));
  const totalCalculatedKg = exactSum(rows.map((r) => r.calculated));

  return {
    rows,
    totalActual,
    totalCalculatedKg,
  };
}

export function computeTripExpenses(inputs) {
  const rent = Math.max(0, Number(inputs.rentForVehicle || 0));
  const driverSal = Math.max(0, Number(inputs.driverSalary || 0));
  const loader1Sal = Math.max(0, Number(inputs.loader1Salary || 0));
  const loader2Sal = Math.max(0, Number(inputs.loader2Salary || 0));

  const startKm = Math.max(0, Number(inputs.startingKm || 0));
  const endKm = Math.max(0, Number(inputs.endingKm || 0));
  const perKm = Math.max(0, Number(inputs.perKmRate || 0));

  const totalLaborRent = exactSum([rent, driverSal, loader1Sal, loader2Sal]);
  const totalKm = endKm >= startKm ? exactSum([endKm, -startKm]) : 0;
  const kmExpense = exactMultiply(totalKm, perKm);
  const grandTotal = exactSum([totalLaborRent, kmExpense]);

  return {
    rentForVehicle: rent,
    driverSalary: driverSal,
    loader1Salary: loader1Sal,
    loader2Salary: loader2Sal,
    totalLaborRentExpense: totalLaborRent,
    startingKm: startKm,
    endingKm: endKm,
    totalKm,
    perKmRate: perKm,
    totalKmExpense: kmExpense,
    totalExpense: grandTotal,
  };
}

export function formatQuantity(num) {
  if (num === null || num === undefined || num === '' || Number.isNaN(Number(num))) {
    return '0';
  }
  const n = Number(num);
  if (Number.isInteger(n)) return n.toLocaleString('en-IN');
  return n.toLocaleString('en-IN', { maximumFractionDigits: 4 });
}

export function formatCurrency(num) {
  if (num === null || num === undefined || num === '' || Number.isNaN(Number(num))) {
    return '₹0';
  }
  const n = Number(num);
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function toInputDateValue(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateIdempotencyKey(prefix = 'req') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
