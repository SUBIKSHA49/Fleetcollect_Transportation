const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const VehicleRegistration = require('../models/VehicleRegistration');
const ShopCollection = require('../models/ShopCollection');
const { exactSum, MATERIAL_DEFINITIONS } = require('../utils/calculations');
const { formatMonthSheetName, formatDateISO } = require('../utils/validators');

let syncQueue = Promise.resolve();
let lastSyncState = {
  lastSyncedAt: null,
  lastError: null,
  sheets: [],
};

function getExcelFilePath() {
  const configured = process.env.EXCEL_FILE_PATH || './exports/Vehicle_Collections.xlsx';
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

function ensureDirectoryExists(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const COLUMNS = [
  // 1-14: Vehicle Details
  { key: 'recordId', header: 'Record ID', width: 22 },
  { key: 'date', header: 'Date', width: 13 },
  { key: 'type', header: 'Type', width: 15 },
  { key: 'registrationNumber', header: 'Registration Number', width: 20 },
  { key: 'ownerName', header: 'Owner Name', width: 20 },
  { key: 'area', header: 'Area', width: 18 },
  { key: 'driver', header: 'Driver', width: 18 },
  { key: 'driverMobile', header: 'Driver Mobile', width: 15 },
  { key: 'loaderTLName', header: 'Loader TL Name', width: 18 },
  { key: 'loaderName', header: 'Loader Name', width: 18 },
  { key: 'loaderMobile', header: 'Loader Mobile', width: 15 },
  { key: 'loader2Name', header: 'Loader 2 Name', width: 18 },
  { key: 'loader2Mobile', header: 'Loader 2 Mobile', width: 15 },
  { key: 'startingKilometer', header: 'Starting KM', width: 13 },

  // 15-23: Shop Collection Details
  { key: 'collectionId', header: 'Collection ID', width: 22 },
  { key: 'status', header: 'Status', width: 18 },
  { key: 'vehicleNumber', header: 'Vehicle Number', width: 18 },
  { key: 'shopNumber', header: 'Shop Number', width: 15 },
  { key: 'areaDetails', header: 'Area Details', width: 22 },
  { key: 'supervisorName', header: 'Supervisor Name', width: 18 },
  { key: 'supervisorMobile', header: 'Supervisor Mobile', width: 17 },
  { key: 'latitude', header: 'Latitude', width: 13 },
  { key: 'longitude', header: 'Longitude', width: 13 },

  // 24-35: Material Conversions & Totals
  { key: 'imfsActual', header: 'IMFS Actual', width: 13 },
  { key: 'imfsCalculated', header: 'IMFS Calc (KG)', width: 15 },
  { key: 'beerActual', header: 'BEER Actual', width: 13 },
  { key: 'beerCalculated', header: 'BEER Calc (KG)', width: 15 },
  { key: 'iflActual', header: 'IFL Actual', width: 13 },
  { key: 'iflCalculated', header: 'IFL Calc (KG)', width: 15 },
  { key: 'wineActual', header: 'WINE Actual', width: 13 },
  { key: 'wineCalculated', header: 'WINE Calc (KG)', width: 15 },
  { key: 'scrapActual', header: 'SCRAP Actual', width: 13 },
  { key: 'scrapCalculated', header: 'SCRAP Calc (KG)', width: 16 },
  { key: 'totalActualCollection', header: 'Total Actual Collection', width: 22 },
  { key: 'totalCalculatedCollectionKg', header: 'Total Calculated (KG)', width: 22 },

  // 36-45: Trip Expense & KM Calculations
  { key: 'rentForVehicle', header: 'Vehicle Rent (₹)', width: 16 },
  { key: 'driverSalary', header: 'Driver Salary (₹)', width: 16 },
  { key: 'loader1Salary', header: 'Loader 1 Salary (₹)', width: 18 },
  { key: 'loader2Salary', header: 'Loader 2 Salary (₹)', width: 18 },
  { key: 'totalLaborRentExpense', header: 'Labor & Rent Total (₹)', width: 22 },
  { key: 'endingKm', header: 'Ending KM', width: 14 },
  { key: 'totalKm', header: 'Total KM', width: 14 },
  { key: 'perKmRate', header: 'Rate / KM (₹)', width: 15 },
  { key: 'totalKmExpense', header: 'KM Expense (₹)', width: 16 },
  { key: 'totalExpense', header: 'Grand Total Expense (₹)', width: 24 },

  // 46: Created Date
  { key: 'createdDate', header: 'Created Date', width: 22 },
];

const BORDER_THIN = {
  top: { style: 'thin', color: { argb: 'FFBFDBFE' } },
  left: { style: 'thin', color: { argb: 'FFBFDBFE' } },
  bottom: { style: 'thin', color: { argb: 'FFBFDBFE' } },
  right: { style: 'thin', color: { argb: 'FFBFDBFE' } },
};

function populateMonthSheet(workbook, monthKey, vehicles, collectionsByVehicle) {
  const sheetName = formatMonthSheetName(monthKey);
  const existing = workbook.getWorksheet(sheetName);
  if (existing) {
    workbook.removeWorksheet(existing.id);
  }

  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: 4, xSplit: 1 }],
    properties: { defaultRowHeight: 20 },
  });

  sheet.columns = COLUMNS.map((c) => ({ key: c.key, width: c.width }));

  // Row 1: Title Banner
  sheet.mergeCells('A1:AT1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = `VEHICLE COLLECTION & MATERIAL MANAGEMENT REPORT — ${sheetName.toUpperCase()}`;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F3D8A' } };
  sheet.getRow(1).height = 30;

  // Row 2: Subtitle / Sync Metadata
  sheet.mergeCells('A2:AT2');
  const subCell = sheet.getCell('A2');
  subCell.value = `Month Sheet: ${sheetName} (Single unified monthly sheet) | Last Synchronized: ${new Date().toISOString()}`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF1E3A8A' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
  sheet.getRow(2).height = 20;

  // Row 3: Section Group Headers
  sheet.mergeCells('A3:N3');
  sheet.getCell('A3').value = 'VEHICLE REGISTRATION DETAILS';
  sheet.getCell('A3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };

  sheet.mergeCells('O3:W3');
  sheet.getCell('O3').value = 'SHOP COLLECTION DETAILS';
  sheet.getCell('O3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };

  sheet.mergeCells('X3:AJ3');
  sheet.getCell('X3').value = 'MATERIAL COLLECTION & CONVERSIONS (KG)';
  sheet.getCell('X3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };

  sheet.mergeCells('AK3:AT3');
  sheet.getCell('AK3').value = 'TRIP EXPENSES & KM CALCULATIONS (₹)';
  sheet.getCell('AK3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F3D8A' } };

  for (const colRef of ['A3', 'O3', 'X3', 'AK3']) {
    const cell = sheet.getCell(colRef);
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  }
  sheet.getRow(3).height = 24;

  // Row 4: Column Headers
  const headerRow = sheet.getRow(4);
  COLUMNS.forEach((col, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
    cell.border = BORDER_THIN;
  });
  headerRow.height = 28;

  // Data rows
  let rowIndex = 5;
  const monthTotals = {
    vehiclesCount: vehicles.length,
    submittedCollectionsCount: 0,
    imfsActual: [],
    imfsCalculated: [],
    beerActual: [],
    beerCalculated: [],
    iflActual: [],
    iflCalculated: [],
    wineActual: [],
    wineCalculated: [],
    scrapActual: [],
    scrapCalculated: [],
    totalActualCollection: [],
    totalCalculatedCollectionKg: [],
    rentForVehicle: [],
    driverSalary: [],
    loader1Salary: [],
    loader2Salary: [],
    totalLaborRentExpense: [],
    totalKm: [],
    totalKmExpense: [],
    totalExpense: [],
  };

  for (const v of vehicles) {
    const shops = collectionsByVehicle.get(v.recordId) || [];
    const exp = v.tripExpense || {};

    if (exp.totalExpense !== undefined && exp.totalExpense > 0) {
      monthTotals.rentForVehicle.push(exp.rentForVehicle || 0);
      monthTotals.driverSalary.push(exp.driverSalary || 0);
      monthTotals.loader1Salary.push(exp.loader1Salary || 0);
      monthTotals.loader2Salary.push(exp.loader2Salary || 0);
      monthTotals.totalLaborRentExpense.push(exp.totalLaborRentExpense || 0);
      monthTotals.totalKm.push(exp.totalKm || 0);
      monthTotals.totalKmExpense.push(exp.totalKmExpense || 0);
      monthTotals.totalExpense.push(exp.totalExpense || 0);
    }

    const baseVehicleData = {
      recordId: v.recordId,
      date: formatDateISO(v.date),
      type: v.type,
      registrationNumber: v.registrationNumber,
      ownerName: v.ownerName,
      area: v.area,
      driver: v.driver,
      driverMobile: v.driverMobile,
      loaderTLName: v.loaderTLName,
      loaderName: v.loaderName,
      loaderMobile: v.loaderMobile,
      loader2Name: v.loader2Name || '-',
      loader2Mobile: v.loader2Mobile || '-',
      startingKilometer: v.startingKilometer,
      rentForVehicle: exp.rentForVehicle ?? '',
      driverSalary: exp.driverSalary ?? '',
      loader1Salary: exp.loader1Salary ?? '',
      loader2Salary: exp.loader2Salary ?? '',
      totalLaborRentExpense: exp.totalLaborRentExpense ?? '',
      endingKm: exp.endingKm ?? '',
      totalKm: exp.totalKm ?? '',
      perKmRate: exp.perKmRate ?? '',
      totalKmExpense: exp.totalKmExpense ?? '',
      totalExpense: exp.totalExpense ?? '',
    };

    if (shops.length === 0) {
      const row = sheet.getRow(rowIndex);
      row.values = {
        ...baseVehicleData,
        collectionId: '-',
        status: 'Vehicle Registered',
        vehicleNumber: v.registrationNumber,
        shopNumber: '-',
        areaDetails: '-',
        supervisorName: '-',
        supervisorMobile: '-',
        latitude: '',
        longitude: '',
        imfsActual: '',
        imfsCalculated: '',
        beerActual: '',
        beerCalculated: '',
        iflActual: '',
        iflCalculated: '',
        wineActual: '',
        wineCalculated: '',
        scrapActual: '',
        scrapCalculated: '',
        totalActualCollection: '',
        totalCalculatedCollectionKg: '',
        createdDate: v.createdDate
          ? new Date(v.createdDate).toISOString().replace('T', ' ').slice(0, 19)
          : '',
      };
      styleDataRow(row, rowIndex);
      rowIndex += 1;
    } else {
      let isFirstShop = true;
      for (const s of shops) {
        const isSubmitted = s.status === 'submitted';
        if (isSubmitted) {
          monthTotals.submittedCollectionsCount += 1;
          monthTotals.imfsActual.push(s.imfsActual || 0);
          monthTotals.imfsCalculated.push(s.imfsCalculated || 0);
          monthTotals.beerActual.push(s.beerActual || 0);
          monthTotals.beerCalculated.push(s.beerCalculated || 0);
          monthTotals.iflActual.push(s.iflActual || 0);
          monthTotals.iflCalculated.push(s.iflCalculated || 0);
          monthTotals.wineActual.push(s.wineActual || 0);
          monthTotals.wineCalculated.push(s.wineCalculated || 0);
          monthTotals.scrapActual.push(s.scrapActual || 0);
          monthTotals.scrapCalculated.push(s.scrapCalculated || 0);
          monthTotals.totalActualCollection.push(s.totalActualCollection || 0);
          monthTotals.totalCalculatedCollectionKg.push(s.totalCalculatedCollectionKg || 0);
        }

        const row = sheet.getRow(rowIndex);
        row.values = {
          ...baseVehicleData,
          // Only show trip expense on first shop row of this vehicle to prevent multiple expense counts
          rentForVehicle: isFirstShop ? (exp.rentForVehicle ?? '') : '',
          driverSalary: isFirstShop ? (exp.driverSalary ?? '') : '',
          loader1Salary: isFirstShop ? (exp.loader1Salary ?? '') : '',
          loader2Salary: isFirstShop ? (exp.loader2Salary ?? '') : '',
          totalLaborRentExpense: isFirstShop ? (exp.totalLaborRentExpense ?? '') : '',
          endingKm: isFirstShop ? (exp.endingKm ?? '') : '',
          totalKm: isFirstShop ? (exp.totalKm ?? '') : '',
          perKmRate: isFirstShop ? (exp.perKmRate ?? '') : '',
          totalKmExpense: isFirstShop ? (exp.totalKmExpense ?? '') : '',
          totalExpense: isFirstShop ? (exp.totalExpense ?? '') : '',
          collectionId: s.collectionId,
          status: isSubmitted ? 'Submitted' : 'Shop Details Saved',
          vehicleNumber: s.vehicleNumber,
          shopNumber: s.shopNumber,
          areaDetails: s.areaDetails,
          supervisorName: s.supervisorName,
          supervisorMobile: s.supervisorMobile,
          latitude: s.latitude !== null && s.latitude !== undefined ? s.latitude : '',
          longitude: s.longitude !== null && s.longitude !== undefined ? s.longitude : '',
          imfsActual: isSubmitted ? s.imfsActual : '',
          imfsCalculated: isSubmitted ? s.imfsCalculated : '',
          beerActual: isSubmitted ? s.beerActual : '',
          beerCalculated: isSubmitted ? s.beerCalculated : '',
          iflActual: isSubmitted ? s.iflActual : '',
          iflCalculated: isSubmitted ? s.iflCalculated : '',
          wineActual: isSubmitted ? s.wineActual : '',
          wineCalculated: isSubmitted ? s.wineCalculated : '',
          scrapActual: isSubmitted ? s.scrapActual : '',
          scrapCalculated: isSubmitted ? s.scrapCalculated : '',
          totalActualCollection: isSubmitted ? s.totalActualCollection : '',
          totalCalculatedCollectionKg: isSubmitted ? s.totalCalculatedCollectionKg : '',
          createdDate: (s.submittedAt || s.createdDate)
            ? new Date(s.submittedAt || s.createdDate).toISOString().replace('T', ' ').slice(0, 19)
            : '',
        };
        styleDataRow(row, rowIndex);
        rowIndex += 1;
        isFirstShop = false;
      }
    }
  }

  // Monthly Grand Total Row right below data
  const totalRow = sheet.getRow(rowIndex);
  totalRow.getCell(1).value = `MONTHLY TOTALS (${sheetName})`;
  totalRow.getCell(15).value = `Vehicles: ${monthTotals.vehiclesCount}`;
  totalRow.getCell(16).value = `Submitted: ${monthTotals.submittedCollectionsCount}`;
  totalRow.getCell(24).value = exactSum(monthTotals.imfsActual);
  totalRow.getCell(25).value = exactSum(monthTotals.imfsCalculated);
  totalRow.getCell(26).value = exactSum(monthTotals.beerActual);
  totalRow.getCell(27).value = exactSum(monthTotals.beerCalculated);
  totalRow.getCell(28).value = exactSum(monthTotals.iflActual);
  totalRow.getCell(29).value = exactSum(monthTotals.iflCalculated);
  totalRow.getCell(30).value = exactSum(monthTotals.wineActual);
  totalRow.getCell(31).value = exactSum(monthTotals.wineCalculated);
  totalRow.getCell(32).value = exactSum(monthTotals.scrapActual);
  totalRow.getCell(33).value = exactSum(monthTotals.scrapCalculated);
  totalRow.getCell(34).value = exactSum(monthTotals.totalActualCollection);
  totalRow.getCell(35).value = exactSum(monthTotals.totalCalculatedCollectionKg);

  // Expense Totals
  totalRow.getCell(36).value = exactSum(monthTotals.rentForVehicle);
  totalRow.getCell(37).value = exactSum(monthTotals.driverSalary);
  totalRow.getCell(38).value = exactSum(monthTotals.loader1Salary);
  totalRow.getCell(39).value = exactSum(monthTotals.loader2Salary);
  totalRow.getCell(40).value = exactSum(monthTotals.totalLaborRentExpense);
  totalRow.getCell(42).value = exactSum(monthTotals.totalKm);
  totalRow.getCell(44).value = exactSum(monthTotals.totalKmExpense);
  totalRow.getCell(45).value = exactSum(monthTotals.totalExpense);

  for (let c = 1; c <= COLUMNS.length; c += 1) {
    const cell = totalRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F3D8A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    cell.border = BORDER_THIN;
    if ((c >= 24 && c <= 35) || (c >= 36 && c <= 45)) {
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
    }
  }
  totalRow.height = 24;

  // Material-wise Monthly Summary Table below
  const summaryStart = rowIndex + 2;
  sheet.mergeCells(`A${summaryStart}:E${summaryStart}`);
  const summaryTitle = sheet.getCell(`A${summaryStart}`);
  summaryTitle.value = `MATERIAL-WISE COLLECTION SUMMARY — ${sheetName.toUpperCase()}`;
  summaryTitle.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  summaryTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
  summaryTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(summaryStart).height = 24;

  const summaryHeaderRow = sheet.getRow(summaryStart + 1);
  const summaryHeaders = [
    'Material Category',
    'Conversion Factor',
    'Total Actual Quantity',
    'Total Calculated Quantity (KG)',
    'Unit',
  ];
  summaryHeaders.forEach((h, idx) => {
    const cell = summaryHeaderRow.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = BORDER_THIN;
  });
  summaryHeaderRow.height = 22;

  MATERIAL_DEFINITIONS.forEach((mat, idx) => {
    const r = sheet.getRow(summaryStart + 2 + idx);
    r.getCell(1).value = mat.label;
    r.getCell(2).value = mat.factor;
    r.getCell(3).value = exactSum(monthTotals[`${mat.key}Actual`]);
    r.getCell(4).value = exactSum(monthTotals[`${mat.key}Calculated`]);
    r.getCell(5).value = 'KG';

    for (let c = 1; c <= 5; c += 1) {
      const cell = r.getCell(c);
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' },
      };
      cell.border = BORDER_THIN;
      cell.alignment = { vertical: 'middle', horizontal: c === 1 || c === 5 ? 'center' : 'right' };
    }
  });

  const summaryTotalRow = sheet.getRow(summaryStart + 2 + MATERIAL_DEFINITIONS.length);
  summaryTotalRow.getCell(1).value = 'GRAND TOTAL';
  summaryTotalRow.getCell(2).value = '-';
  summaryTotalRow.getCell(3).value = exactSum(monthTotals.totalActualCollection);
  summaryTotalRow.getCell(4).value = exactSum(monthTotals.totalCalculatedCollectionKg);
  summaryTotalRow.getCell(5).value = 'KG';
  for (let c = 1; c <= 5; c += 1) {
    const cell = summaryTotalRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F3D8A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    cell.border = BORDER_THIN;
    cell.alignment = { vertical: 'middle', horizontal: c === 1 || c === 5 ? 'center' : 'right' };
  }

  return sheetName;
}

function styleDataRow(row, rowIndex) {
  const isEven = rowIndex % 2 === 0;
  for (let c = 1; c <= COLUMNS.length; c += 1) {
    const cell = row.getCell(c);
    cell.font = {
      name: 'Calibri',
      size: 10,
      bold: c === 1 || c === 4 || c === 34 || c === 35 || c === 45,
      color: { argb: c === 35 || c === 45 ? 'FF1D4ED8' : 'FF0F172A' },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: isEven ? 'FFF8FBFF' : 'FFFFFFFF' },
    };
    cell.border = BORDER_THIN;
    if (c === 14 || (c >= 22 && c <= 45)) {
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
    } else {
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
    }
  }
  row.height = 20;
}

async function writeWorkbookWithRetry(workbook, filePath, maxAttempts = 3) {
  ensureDirectoryExists(filePath);
  const tempPath = `${filePath}.tmp`;
  let lastErr = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await workbook.xlsx.writeFile(tempPath);
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        fs.renameSync(tempPath, filePath);
      } catch (renameErr) {
        await workbook.xlsx.writeFile(filePath);
        if (fs.existsSync(tempPath)) {
          try { fs.unlinkSync(tempPath); } catch (_) { /* ignore */ }
        }
      }
      return;
    } catch (err) {
      lastErr = err;
      if (fs.existsSync(tempPath)) {
        try { fs.unlinkSync(tempPath); } catch (_) { /* ignore */ }
      }
      if (attempt < maxAttempts) {
        const delayMs = attempt * 350;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastErr;
}

async function executeSyncAllMonths() {
  const filePath = getExcelFilePath();
  const [vehicles, collections] = await Promise.all([
    VehicleRegistration.find().sort({ date: 1, createdDate: 1 }).lean(),
    ShopCollection.find().sort({ createdDate: 1 }).lean(),
  ]);

  const monthKeysSet = new Set();
  const vehiclesByMonth = new Map();
  const collectionsByVehicle = new Map();

  for (const v of vehicles) {
    monthKeysSet.add(v.monthKey);
    if (!vehiclesByMonth.has(v.monthKey)) {
      vehiclesByMonth.set(v.monthKey, []);
    }
    vehiclesByMonth.get(v.monthKey).push(v);
  }

  for (const c of collections) {
    if (!collectionsByVehicle.has(c.vehicleRecordId)) {
      collectionsByVehicle.set(c.vehicleRecordId, []);
    }
    collectionsByVehicle.get(c.vehicleRecordId).push(c);
  }

  const sortedMonths = Array.from(monthKeysSet).sort();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Vehicle Collection Management System';
  workbook.created = new Date();
  workbook.modified = new Date();

  const createdSheets = [];

  if (sortedMonths.length === 0) {
    const now = new Date();
    const currentMonthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const name = populateMonthSheet(workbook, currentMonthKey, [], collectionsByVehicle);
    createdSheets.push(name);
  } else {
    for (const monthKey of sortedMonths) {
      const monthVehicles = vehiclesByMonth.get(monthKey) || [];
      const name = populateMonthSheet(workbook, monthKey, monthVehicles, collectionsByVehicle);
      createdSheets.push(name);
    }
  }

  await writeWorkbookWithRetry(workbook, filePath, 3);

  await Promise.all([
    VehicleRegistration.updateMany({ excelSynced: false }, { $set: { excelSynced: true } }),
    ShopCollection.updateMany({ excelSynced: false }, { $set: { excelSynced: true } }),
  ]);

  lastSyncState = {
    lastSyncedAt: new Date().toISOString(),
    lastError: null,
    sheets: createdSheets,
    filePath,
  };

  return {
    synced: true,
    sheets: createdSheets,
    filePath,
    lastSyncedAt: lastSyncState.lastSyncedAt,
  };
}

function syncExcelFromMongo() {
  const run = syncQueue.then(() => executeSyncAllMonths());
  syncQueue = run.catch(() => {});

  return run.catch((err) => {
    lastSyncState = {
      ...lastSyncState,
      lastError: err.message || 'Excel synchronization failed',
    };
    console.error('[ExcelSync] Synchronization failed after retries:', err.message);
    return {
      synced: false,
      error: err.message || 'Excel synchronization failed',
    };
  });
}

function getExcelStatus() {
  const filePath = getExcelFilePath();
  const exists = fs.existsSync(filePath);
  const stats = exists ? fs.statSync(filePath) : null;
  return {
    exists,
    filePath,
    fileName: path.basename(filePath),
    sizeBytes: stats ? stats.size : 0,
    modifiedAt: stats ? stats.mtime.toISOString() : null,
    ...lastSyncState,
  };
}

module.exports = {
  syncExcelFromMongo,
  getExcelStatus,
  getExcelFilePath,
};
