const VehicleRegistration = require('../models/VehicleRegistration');
const ShopCollection = require('../models/ShopCollection');
const { generateCollectionId } = require('../utils/idGenerator');
const { isValidMobile, sanitizeMobile } = require('../utils/validators');
const { calculateMaterials, calculateDistanceFromCoimbatore } = require('../utils/calculations');
const { syncExcelFromMongo } = require('../services/excelService');

function validateShopPayload(body) {
  const errors = [];

  if (!String(body.vehicleNumber || '').trim()) {
    errors.push('Vehicle Number is required.');
  }
  if (!String(body.shopNumber || '').trim()) {
    errors.push('Shop Number is required.');
  }
  if (!String(body.areaDetails || '').trim()) {
    errors.push('Area Details are required.');
  }
  if (!String(body.supervisorName || '').trim()) {
    errors.push('Supervisor Name is required.');
  }
  if (!isValidMobile(body.supervisorMobile)) {
    errors.push('Supervisor Mobile Number must be a valid 10-digit Indian number starting with 6, 7, 8, or 9.');
  }

  // Latitude and Longitude are OPTIONAL
  if (body.latitude !== '' && body.latitude !== null && body.latitude !== undefined) {
    const lat = Number(body.latitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      errors.push('Latitude must be a valid decimal number between -90 and 90.');
    }
  }

  if (body.longitude !== '' && body.longitude !== null && body.longitude !== undefined) {
    const lng = Number(body.longitude);
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      errors.push('Longitude must be a valid decimal number between -180 and 180.');
    }
  }

  return errors;
}

function parseCoordinate(val) {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

async function createShopCollection(req, res, next) {
  try {
    const body = req.body || {};
    const vehicleRecordId = String(body.vehicleRecordId || '').trim();
    const idempotencyKey = String(body.idempotencyKey || '').trim() || undefined;

    if (!vehicleRecordId) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle Record ID is required.',
      });
    }

    if (idempotencyKey) {
      const existing = await ShopCollection.findOne({ idempotencyKey });
      if (existing) {
        return res.status(200).json({
          success: true,
          message: 'Shop collection details already saved.',
          duplicatePrevented: true,
          data: existing,
        });
      }
    }

    const vehicle = await VehicleRegistration.findOne({ recordId: vehicleRecordId });
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: `Vehicle registration not found for Record ID: ${vehicleRecordId}`,
      });
    }

    const errors = validateShopPayload(body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const collectionId = generateCollectionId(vehicle.date);
    const latitude = parseCoordinate(body.latitude);
    const longitude = parseCoordinate(body.longitude);
    const distanceFromCoimbatore = calculateDistanceFromCoimbatore(latitude, longitude);

    const collection = await ShopCollection.create({
      collectionId,
      vehicleRecordId: vehicle.recordId,
      vehicleRef: vehicle._id,
      monthKey: vehicle.monthKey,
      vehicleNumber: vehicle.registrationNumber, // Always taken from Page 1 vehicle record
      shopNumber: String(body.shopNumber).trim(),
      areaDetails: String(body.areaDetails).trim(),
      supervisorName: String(body.supervisorName).trim(),
      supervisorMobile: sanitizeMobile(body.supervisorMobile),
      latitude,
      longitude,
      distanceFromCoimbatore,
      status: 'shop_saved',
      idempotencyKey,
      excelSynced: false,
      createdBy: req.user._id,
    });

    const excelSync = await syncExcelFromMongo();
    const refreshed = await ShopCollection.findById(collection._id);

    return res.status(201).json({
      success: true,
      message: 'Shop collection details saved to MongoDB.',
      data: refreshed,
      excelSync,
    });
  } catch (err) {
    next(err);
  }
}

async function updateShopDetails(req, res, next) {
  try {
    const { collectionId } = req.params;
    const body = req.body || {};

    const collection = await ShopCollection.findOne({ collectionId });
    if (!collection) {
      return res.status(404).json({
        success: false,
        message: `Shop collection not found for Collection ID: ${collectionId}`,
      });
    }

    const errors = validateShopPayload(body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const latitude = parseCoordinate(body.latitude);
    const longitude = parseCoordinate(body.longitude);
    const distanceFromCoimbatore = calculateDistanceFromCoimbatore(latitude, longitude);

    collection.shopNumber = String(body.shopNumber).trim();
    collection.areaDetails = String(body.areaDetails).trim();
    collection.supervisorName = String(body.supervisorName).trim();
    collection.supervisorMobile = sanitizeMobile(body.supervisorMobile);
    collection.latitude = latitude;
    collection.longitude = longitude;
    collection.distanceFromCoimbatore = distanceFromCoimbatore;
    collection.excelSynced = false;

    await collection.save();
    const excelSync = await syncExcelFromMongo();
    const refreshed = await ShopCollection.findById(collection._id);

    return res.status(200).json({
      success: true,
      message: 'Shop collection details updated successfully.',
      data: refreshed,
      excelSync,
    });
  } catch (err) {
    next(err);
  }
}

async function submitMaterialCollection(req, res, next) {
  try {
    const { collectionId } = req.params;
    const body = req.body || {};

    const collection = await ShopCollection.findOne({ collectionId });
    if (!collection) {
      return res.status(404).json({
        success: false,
        message: `Shop collection not found for Collection ID: ${collectionId}`,
      });
    }

    let computed;
    try {
      computed = calculateMaterials(body);
    } catch (calcErr) {
      return res.status(400).json({
        success: false,
        message: calcErr.message,
      });
    }

    if (computed.totalActualCollection <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a quantity greater than 0 for at least one material category.',
      });
    }

    collection.imfsActual = computed.imfsActual;
    collection.imfsCalculated = computed.imfsCalculated;
    collection.beerActual = computed.beerActual;
    collection.beerCalculated = computed.beerCalculated;
    collection.iflActual = computed.iflActual;
    collection.iflCalculated = computed.iflCalculated;
    collection.wineActual = computed.wineActual;
    collection.wineCalculated = computed.wineCalculated;
    collection.scrapActual = computed.scrapActual;
    collection.scrapCalculated = computed.scrapCalculated;
    collection.totalActualCollection = computed.totalActualCollection;
    collection.totalCalculatedCollectionKg = computed.totalCalculatedCollectionKg;
    collection.status = 'submitted';
    collection.submittedAt = collection.submittedAt || new Date();
    collection.excelSynced = false;

    await collection.save();

    const excelSync = await syncExcelFromMongo();
    const refreshed = await ShopCollection.findById(collection._id).lean();
    const vehicle = await VehicleRegistration.findOne({
      recordId: collection.vehicleRecordId,
    }).lean();

    return res.status(200).json({
      success: true,
      message: excelSync.synced
        ? 'Material collection submitted, saved to MongoDB, and synchronized to Excel.'
        : 'Material collection saved to MongoDB. Excel sync will retry.',
      data: {
        collection: refreshed,
        vehicle,
      },
      excelSync,
    });
  } catch (err) {
    next(err);
  }
}

async function getCollectionById(req, res, next) {
  try {
    const { collectionId } = req.params;
    const collection = await ShopCollection.findOne({ collectionId }).lean();
    if (!collection) {
      return res.status(404).json({
        success: false,
        message: `Shop collection not found for Collection ID: ${collectionId}`,
      });
    }

    const vehicle = await VehicleRegistration.findOne({
      recordId: collection.vehicleRecordId,
    }).lean();

    return res.status(200).json({
      success: true,
      data: {
        collection,
        vehicle,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listCollectionsByVehicle(req, res, next) {
  try {
    const { recordId } = req.params;
    const collections = await ShopCollection.find({ vehicleRecordId: recordId }).lean();

    // Sort ascending based on distance from Coimbatore
    collections.sort((a, b) => {
      const distA = a.distanceFromCoimbatore;
      const distB = b.distanceFromCoimbatore;

      if (distA !== null && distB !== null) {
        return distA - distB;
      }
      if (distA !== null && distB === null) return -1;
      if (distA === null && distB !== null) return 1;

      return new Date(a.createdDate) - new Date(b.createdDate);
    });

    return res.status(200).json({
      success: true,
      count: collections.length,
      data: collections,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteShopCollection(req, res, next) {
  try {
    const { collectionId } = req.params;
    const deleted = await ShopCollection.findOneAndDelete({ collectionId });
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: `Shop collection not found for Collection ID: ${collectionId}`,
      });
    }

    await syncExcelFromMongo();

    return res.status(200).json({
      success: true,
      message: `Shop #${deleted.shopNumber} removed from today's plan.`,
      data: deleted,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createShopCollection,
  updateShopDetails,
  submitMaterialCollection,
  getCollectionById,
  listCollectionsByVehicle,
  deleteShopCollection,
};
