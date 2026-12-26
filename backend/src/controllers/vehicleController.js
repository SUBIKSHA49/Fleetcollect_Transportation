const VehicleRegistration = require('../models/VehicleRegistration');
const ShopCollection = require('../models/ShopCollection');
const { generateVehicleRecordId } = require('../utils/idGenerator');
const { isValidMobile, sanitizeMobile, getMonthKey, formatDateISO } = require('../utils/validators');
const { syncExcelFromMongo } = require('../services/excelService');
const { exactSum, calculateTripExpenses } = require('../utils/calculations');

function validateVehiclePayload(body) {
  const errors = [];

  if (!body.date || Number.isNaN(new Date(body.date).getTime())) {
    errors.push('A valid Date is required.');
  }
  if (!String(body.type || '').trim()) {
    errors.push('Vehicle Type is required.');
  }
  if (!String(body.registrationNumber || '').trim()) {
    errors.push('Registration Number is required.');
  }
  if (!String(body.ownerName || '').trim()) {
    errors.push('Owner Name is required.');
  }
  if (!String(body.area || '').trim()) {
    errors.push('Area is required.');
  }
  if (!String(body.driver || '').trim()) {
    errors.push('Driver Name is required.');
  }
  if (!isValidMobile(body.driverMobile)) {
    errors.push('Driver Mobile must be a valid 10-digit Indian number starting with 6, 7, 8, or 9.');
  }
  if (!String(body.loaderTLName || '').trim()) {
    errors.push('Loader TL Name is required.');
  }
  if (!String(body.loaderName || '').trim()) {
    errors.push('Loader Name is required.');
  }
  if (!isValidMobile(body.loaderMobile)) {
    errors.push('Loader Mobile Number must be a valid 10-digit Indian number starting with 6, 7, 8, or 9.');
  }

  const loader2Name = String(body.loader2Name || '').trim();
  const loader2Mobile = sanitizeMobile(body.loader2Mobile);
  if (loader2Mobile && !isValidMobile(loader2Mobile)) {
    errors.push('Loader 2 Mobile Number must be a valid 10-digit Indian number starting with 6, 7, 8, or 9.');
  }
  if (loader2Name && !loader2Mobile) {
    errors.push('Loader 2 Mobile Number is required when Loader 2 Name is provided.');
  }

  const startingKm = Number(body.startingKilometer);
  if (
    body.startingKilometer === '' ||
    body.startingKilometer === null ||
    body.startingKilometer === undefined ||
    !Number.isFinite(startingKm) ||
    startingKm < 0
  ) {
    errors.push('Starting Kilometer must be a valid non-negative number.');
  }

  return errors;
}

function getDayDateRange(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  const startOfDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
  const endOfDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
  return { startOfDay, endOfDay };
}

async function getActiveTrip(req, res, next) {
  try {
    const { date } = req.query;
    const { startOfDay, endOfDay } = getDayDateRange(date || new Date());

    const activeVehicle = await VehicleRegistration.findOne({
      date: { $gte: startOfDay, $lte: endOfDay },
      isLocked: true,
      tripStatus: 'active',
    }).lean();

    if (!activeVehicle) {
      return res.status(200).json({
        success: true,
        hasActiveTrip: false,
        data: null,
      });
    }

    const collections = await ShopCollection.find({ vehicleRecordId: activeVehicle.recordId }).lean();
    collections.sort((a, b) => {
      const distA = a.distanceFromCoimbatore;
      const distB = b.distanceFromCoimbatore;
      if (distA !== null && distB !== null) return distA - distB;
      if (distA !== null && distB === null) return -1;
      if (distA === null && distB !== null) return 1;
      return new Date(a.createdDate) - new Date(b.createdDate);
    });

    return res.status(200).json({
      success: true,
      hasActiveTrip: true,
      data: {
        ...activeVehicle,
        shopCollections: collections,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function releaseLock(req, res, next) {
  try {
    const { recordId } = req.params;
    const existing = await VehicleRegistration.findOne({ recordId });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Vehicle registration not found for Record ID: ${recordId}`,
      });
    }

    existing.isLocked = false;
    existing.tripStatus = 'completed';
    existing.completedAt = new Date();
    existing.excelSynced = false;

    await existing.save();
    const excelSync = await syncExcelFromMongo();
    const refreshed = await VehicleRegistration.findById(existing._id).lean();

    return res.status(200).json({
      success: true,
      message: `Trip for ${refreshed.registrationNumber} completed and lock released. Saved & Exited successfully.`,
      data: refreshed,
      excelSync,
    });
  } catch (err) {
    next(err);
  }
}

async function changeTripArea(req, res, next) {
  try {
    const { recordId } = req.params;
    const area = String(req.body?.area || '').trim();
    if (!area) {
      return res.status(400).json({
        success: false,
        message: 'New area is required.',
      });
    }

    const existing = await VehicleRegistration.findOne({ recordId });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Vehicle registration not found for Record ID: ${recordId}`,
      });
    }

    existing.area = area;
    existing.excelSynced = false;
    await existing.save();

    const excelSync = await syncExcelFromMongo();
    const refreshed = await VehicleRegistration.findById(existing._id).lean();

    return res.status(200).json({
      success: true,
      message: `Trip area updated to "${area}".`,
      data: refreshed,
      excelSync,
    });
  } catch (err) {
    next(err);
  }
}

async function createVehicleRegistration(req, res, next) {
  try {
    const body = req.body || {};
    const idempotencyKey = String(body.idempotencyKey || '').trim() || undefined;

    const parsedDate = new Date(body.date || new Date());
    const { startOfDay, endOfDay } = getDayDateRange(parsedDate);

    // One trip per day lock check:
    const activeDayTrip = await VehicleRegistration.findOne({
      date: { $gte: startOfDay, $lte: endOfDay },
      isLocked: true,
      tripStatus: 'active',
    });

    if (activeDayTrip) {
      return res.status(200).json({
        success: true,
        alreadyLocked: true,
        message: `An active trip (${activeDayTrip.registrationNumber}) is already locked for ${formatDateISO(parsedDate)}. Release lock with Save & Exit before starting a new trip.`,
        data: activeDayTrip,
      });
    }

    if (idempotencyKey) {
      const existing = await VehicleRegistration.findOne({ idempotencyKey });
      if (existing) {
        return res.status(200).json({
          success: true,
          message: 'Vehicle registration already saved.',
          duplicatePrevented: true,
          data: existing,
          excelSync: { synced: existing.excelSynced },
        });
      }
    }

    const errors = validateVehiclePayload(body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const monthKey = getMonthKey(parsedDate);
    const recordId = generateVehicleRecordId(parsedDate);
    const startingKm = Number(body.startingKilometer);

    const vehicle = await VehicleRegistration.create({
      recordId,
      date: parsedDate,
      monthKey,
      type: String(body.type).trim(),
      registrationNumber: String(body.registrationNumber).trim().toUpperCase(),
      ownerName: String(body.ownerName).trim(),
      area: String(body.area).trim(),
      driver: String(body.driver).trim(),
      driverMobile: sanitizeMobile(body.driverMobile),
      loaderTLName: String(body.loaderTLName).trim(),
      loaderName: String(body.loaderName).trim(),
      loaderMobile: sanitizeMobile(body.loaderMobile),
      loader2Name: String(body.loader2Name || '').trim(),
      loader2Mobile: sanitizeMobile(body.loader2Mobile),
      startingKilometer: startingKm,
      isLocked: true,
      tripStatus: 'active',
      tripExpense: {
        startingKm,
      },
      idempotencyKey,
      excelSynced: false,
      createdBy: req.user._id,
    });

    const excelSync = await syncExcelFromMongo();
    const refreshed = await VehicleRegistration.findById(vehicle._id);

    return res.status(201).json({
      success: true,
      message: excelSync.synced
        ? 'Vehicle registered & locked for today\'s trip. You can now add multiple shops.'
        : 'Vehicle registered. Excel sync pending.',
      data: refreshed,
      excelSync,
    });
  } catch (err) {
    next(err);
  }
}

async function updateVehicleRegistration(req, res, next) {
  try {
    const { recordId } = req.params;
    const body = req.body || {};

    const existing = await VehicleRegistration.findOne({ recordId });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Vehicle registration not found for Record ID: ${recordId}`,
      });
    }

    const errors = validateVehiclePayload(body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const parsedDate = new Date(body.date);
    const monthKey = getMonthKey(parsedDate);

    existing.date = parsedDate;
    existing.monthKey = monthKey;
    existing.type = String(body.type).trim();
    existing.registrationNumber = String(body.registrationNumber).trim().toUpperCase();
    existing.ownerName = String(body.ownerName).trim();
    existing.area = String(body.area).trim();
    existing.driver = String(body.driver).trim();
    existing.driverMobile = sanitizeMobile(body.driverMobile);
    existing.loaderTLName = String(body.loaderTLName).trim();
    existing.loaderName = String(body.loaderName).trim();
    existing.loaderMobile = sanitizeMobile(body.loaderMobile);
    existing.loader2Name = String(body.loader2Name || '').trim();
    existing.loader2Mobile = sanitizeMobile(body.loader2Mobile);
    existing.startingKilometer = Number(body.startingKilometer);
    if (!existing.tripExpense || !existing.tripExpense.startingKm) {
      existing.tripExpense = existing.tripExpense || {};
      existing.tripExpense.startingKm = Number(body.startingKilometer);
    }
    existing.excelSynced = false;

    await existing.save();

    await ShopCollection.updateMany(
      { vehicleRecordId: recordId },
      { $set: { monthKey, vehicleNumber: existing.registrationNumber, excelSynced: false } }
    );

    const excelSync = await syncExcelFromMongo();
    const refreshed = await VehicleRegistration.findById(existing._id);

    return res.status(200).json({
      success: true,
      message: excelSync.synced
        ? 'Vehicle registration updated in MongoDB and synced to Excel.'
        : 'Vehicle registration updated in MongoDB. Excel sync pending.',
      data: refreshed,
      excelSync,
    });
  } catch (err) {
    next(err);
  }
}

async function saveTripExpenses(req, res, next) {
  try {
    const { recordId } = req.params;
    const body = req.body || {};

    const existing = await VehicleRegistration.findOne({ recordId });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Vehicle registration not found for Record ID: ${recordId}`,
      });
    }

    const inputData = {
      ...body,
      startingKm:
        body.startingKm !== undefined && body.startingKm !== ''
          ? Number(body.startingKm)
          : existing.startingKilometer,
    };

    let computed;
    try {
      computed = calculateTripExpenses(inputData);
    } catch (calcErr) {
      return res.status(400).json({
        success: false,
        message: calcErr.message,
      });
    }

    existing.tripExpense = {
      ...computed,
      savedAt: new Date(),
    };
    existing.excelSynced = false;

    await existing.save();

    const excelSync = await syncExcelFromMongo();
    const refreshed = await VehicleRegistration.findById(existing._id).lean();

    return res.status(200).json({
      success: true,
      message: excelSync.synced
        ? 'Trip expenses saved to MongoDB and synchronized to monthly Excel sheet.'
        : 'Trip expenses saved to MongoDB. Excel sync will retry.',
      data: refreshed,
      excelSync,
    });
  } catch (err) {
    next(err);
  }
}

async function getVehicleByRecordId(req, res, next) {
  try {
    const { recordId } = req.params;
    const vehicle = await VehicleRegistration.findOne({ recordId }).lean();
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: `Vehicle registration not found for Record ID: ${recordId}`,
      });
    }

    const collections = await ShopCollection.find({ vehicleRecordId: recordId }).lean();
    collections.sort((a, b) => {
      const distA = a.distanceFromCoimbatore;
      const distB = b.distanceFromCoimbatore;
      if (distA !== null && distB !== null) return distA - distB;
      if (distA !== null && distB === null) return -1;
      if (distA === null && distB !== null) return 1;
      return new Date(a.createdDate) - new Date(b.createdDate);
    });

    return res.status(200).json({
      success: true,
      data: {
        ...vehicle,
        shopCollections: collections,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listVehicles(req, res, next) {
  try {
    const { search = '', month = '' } = req.query;
    const filter = {};

    if (month && /^\d{4}-\d{2}$/.test(month)) {
      filter.monthKey = month;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { recordId: regex },
        { registrationNumber: regex },
        { ownerName: regex },
        { driver: regex },
        { area: regex },
      ];
    }

    const vehicles = await VehicleRegistration.find(filter)
      .sort({ date: -1, createdDate: -1 })
      .lean();

    const recordIds = vehicles.map((v) => v.recordId);
    const collections = await ShopCollection.find({ vehicleRecordId: { $in: recordIds } }).lean();

    const map = new Map();
    for (const c of collections) {
      if (!map.has(c.vehicleRecordId)) map.set(c.vehicleRecordId, []);
      map.get(c.vehicleRecordId).push(c);
    }

    const enriched = vehicles.map((v) => {
      const shops = map.get(v.recordId) || [];
      shops.sort((a, b) => {
        const distA = a.distanceFromCoimbatore;
        const distB = b.distanceFromCoimbatore;
        if (distA !== null && distB !== null) return distA - distB;
        if (distA !== null && distB === null) return -1;
        if (distA === null && distB !== null) return 1;
        return new Date(a.createdDate) - new Date(b.createdDate);
      });

      const submitted = shops.filter((s) => s.status === 'submitted');
      return {
        ...v,
        shopCount: shops.length,
        submittedCount: submitted.length,
        totalActualCollection: exactSum(submitted.map((s) => s.totalActualCollection || 0)),
        totalCalculatedCollectionKg: exactSum(
          submitted.map((s) => s.totalCalculatedCollectionKg || 0)
        ),
        shopCollections: shops,
      };
    });

    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
}

async function getDashboardStats(req, res, next) {
  try {
    const [allVehicles, allCollections, unsyncedVehicles, unsyncedCollections] = await Promise.all([
      VehicleRegistration.find().lean(),
      ShopCollection.find({ status: 'submitted' }).lean(),
      VehicleRegistration.countDocuments({ excelSynced: false }),
      ShopCollection.countDocuments({ excelSynced: false }),
    ]);

    const totalActual = exactSum(allCollections.map((c) => c.totalActualCollection || 0));
    const totalCalculatedKg = exactSum(
      allCollections.map((c) => c.totalCalculatedCollectionKg || 0)
    );

    const materialTotals = {
      imfsActual: exactSum(allCollections.map((c) => c.imfsActual || 0)),
      imfsCalculated: exactSum(allCollections.map((c) => c.imfsCalculated || 0)),
      beerActual: exactSum(allCollections.map((c) => c.beerActual || 0)),
      beerCalculated: exactSum(allCollections.map((c) => c.beerCalculated || 0)),
      iflActual: exactSum(allCollections.map((c) => c.iflActual || 0)),
      iflCalculated: exactSum(allCollections.map((c) => c.iflCalculated || 0)),
      wineActual: exactSum(allCollections.map((c) => c.wineActual || 0)),
      wineCalculated: exactSum(allCollections.map((c) => c.wineCalculated || 0)),
      scrapActual: exactSum(allCollections.map((c) => c.scrapActual || 0)),
      scrapCalculated: exactSum(allCollections.map((c) => c.scrapCalculated || 0)),
    };

    const expenseTotals = {
      totalRent: exactSum(allVehicles.map((v) => v.tripExpense?.rentForVehicle || 0)),
      totalDriverSalaries: exactSum(allVehicles.map((v) => v.tripExpense?.driverSalary || 0)),
      totalLoaderSalaries: exactSum(
        allVehicles.map(
          (v) => (v.tripExpense?.loader1Salary || 0) + (v.tripExpense?.loader2Salary || 0)
        )
      ),
      totalLaborRentExpense: exactSum(
        allVehicles.map((v) => v.tripExpense?.totalLaborRentExpense || 0)
      ),
      totalKmTraveled: exactSum(allVehicles.map((v) => v.tripExpense?.totalKm || 0)),
      totalKmExpense: exactSum(allVehicles.map((v) => v.tripExpense?.totalKmExpense || 0)),
      grandTotalExpense: exactSum(allVehicles.map((v) => v.tripExpense?.totalExpense || 0)),
    };

    const distinctMonths = await VehicleRegistration.distinct('monthKey');

    return res.status(200).json({
      success: true,
      data: {
        totalVehicles: allVehicles.length,
        totalSubmittedCollections: allCollections.length,
        totalActualCollection: totalActual,
        totalCalculatedCollectionKg: totalCalculatedKg,
        materialTotals,
        expenseTotals,
        months: distinctMonths.sort().reverse(),
        pendingExcelSyncCount: unsyncedVehicles + unsyncedCollections,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getActiveTrip,
  releaseLock,
  changeTripArea,
  createVehicleRegistration,
  updateVehicleRegistration,
  saveTripExpenses,
  getVehicleByRecordId,
  listVehicles,
  getDashboardStats,
};
