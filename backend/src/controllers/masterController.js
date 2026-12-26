const {
  AreaMaster,
  ShopMaster,
  LoaderMaster,
  DriverMaster,
  VehicleMaster,
} = require('../models/MasterData');
const { isValidMobile, sanitizeMobile } = require('../utils/validators');

async function ensureAreaExists(areaName, userId) {
  const cleaned = String(areaName || '').trim();
  if (!cleaned) return;
  const existing = await AreaMaster.findOne({
    name: { $regex: new RegExp(`^${cleaned.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
  });
  if (!existing) {
    await AreaMaster.create({ name: cleaned, createdBy: userId });
  }
}

async function getAllMasters(req, res, next) {
  try {
    const [areas, shops, loaders, drivers, vehicles] = await Promise.all([
      AreaMaster.find().sort({ name: 1 }).lean(),
      ShopMaster.find().sort({ area: 1, shopNumber: 1 }).lean(),
      LoaderMaster.find().sort({ name: 1 }).lean(),
      DriverMaster.find().sort({ name: 1 }).lean(),
      VehicleMaster.find().sort({ vehicleNumber: 1 }).lean(),
    ]);

    // Merge any unique areas from shops if not already in AreaMaster
    const areaMap = new Map();
    areas.forEach((a) => areaMap.set(a.name.toLowerCase(), a));
    shops.forEach((s) => {
      if (s.area && !areaMap.has(s.area.toLowerCase())) {
        areaMap.set(s.area.toLowerCase(), { _id: `derived-${s.area}`, name: s.area });
      }
    });

    return res.status(200).json({
      success: true,
      data: {
        areas: Array.from(areaMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
        shops,
        loaders,
        drivers,
        vehicles,
      },
    });
  } catch (err) {
    next(err);
  }
}

// --- AREAS ---
async function createArea(req, res, next) {
  try {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      return res.status(400).json({ success: false, message: 'Area name is required.' });
    }
    const duplicate = await AreaMaster.findOne({
      name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });
    if (duplicate) {
      return res.status(400).json({ success: false, message: `Area "${name}" already exists.` });
    }
    const created = await AreaMaster.create({ name, createdBy: req.user._id });
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
}

async function deleteArea(req, res, next) {
  try {
    const deleted = await AreaMaster.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Area not found.' });
    }
    return res.status(200).json({ success: true, message: 'Area deleted.' });
  } catch (err) {
    next(err);
  }
}

// --- SHOPS ---
async function getShopsByArea(req, res, next) {
  try {
    const area = String(req.query.area || '').trim();
    const filter = area
      ? { area: { $regex: new RegExp(`^${area.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }
      : {};
    const shops = await ShopMaster.find(filter).sort({ shopNumber: 1 }).lean();
    return res.status(200).json({ success: true, data: shops });
  } catch (err) {
    next(err);
  }
}

async function createShop(req, res, next) {
  try {
    const shopNumber = String(req.body?.shopNumber || '').trim();
    const area = String(req.body?.area || '').trim();
    const areaDetails = String(req.body?.areaDetails || '').trim();
    const supervisorName = String(req.body?.supervisorName || '').trim();
    const supervisorMobile = sanitizeMobile(req.body?.supervisorMobile);

    if (!shopNumber) {
      return res.status(400).json({ success: false, message: 'Shop number is required.' });
    }
    if (!area) {
      return res.status(400).json({ success: false, message: 'Area is required.' });
    }
    if (supervisorMobile && !isValidMobile(supervisorMobile)) {
      return res.status(400).json({
        success: false,
        message: 'Supervisor mobile must be a valid 10-digit Indian number (starting with 6-9).',
      });
    }

    const duplicate = await ShopMaster.findOne({
      shopNumber: { $regex: new RegExp(`^${shopNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      area: { $regex: new RegExp(`^${area.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });
    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: `Shop "${shopNumber}" is already mapped under "${area}".`,
      });
    }

    await ensureAreaExists(area, req.user._id);

    const created = await ShopMaster.create({
      shopNumber,
      area,
      areaDetails,
      supervisorName,
      supervisorMobile,
      createdBy: req.user._id,
    });

    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
}

async function updateShop(req, res, next) {
  try {
    const shopNumber = String(req.body?.shopNumber || '').trim();
    const area = String(req.body?.area || '').trim();
    const areaDetails = String(req.body?.areaDetails || '').trim();
    const supervisorName = String(req.body?.supervisorName || '').trim();
    const supervisorMobile = sanitizeMobile(req.body?.supervisorMobile);

    if (!shopNumber || !area) {
      return res.status(400).json({ success: false, message: 'Shop number and area are required.' });
    }
    if (supervisorMobile && !isValidMobile(supervisorMobile)) {
      return res.status(400).json({
        success: false,
        message: 'Supervisor mobile must be a valid 10-digit Indian number (starting with 6-9).',
      });
    }

    await ensureAreaExists(area, req.user._id);

    const updated = await ShopMaster.findByIdAndUpdate(
      req.params.id,
      { shopNumber, area, areaDetails, supervisorName, supervisorMobile },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Shop master not found.' });
    }
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

async function deleteShop(req, res, next) {
  try {
    const deleted = await ShopMaster.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Shop master not found.' });
    }
    return res.status(200).json({ success: true, message: 'Shop deleted from masters.' });
  } catch (err) {
    next(err);
  }
}

// --- LOADERS ---
async function createLoader(req, res, next) {
  try {
    const name = String(req.body?.name || '').trim();
    const mobile = sanitizeMobile(req.body?.mobile);

    if (!name) {
      return res.status(400).json({ success: false, message: 'Loader name is required.' });
    }
    if (!isValidMobile(mobile)) {
      return res.status(400).json({
        success: false,
        message: 'Valid 10-digit Indian loader mobile number (starting with 6-9) is required.',
      });
    }

    const duplicate = await LoaderMaster.findOne({
      name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      mobile,
    });
    if (duplicate) {
      return res.status(400).json({ success: false, message: 'Loader with this name and number already exists.' });
    }

    const created = await LoaderMaster.create({ name, mobile, createdBy: req.user._id });
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
}

async function updateLoader(req, res, next) {
  try {
    const name = String(req.body?.name || '').trim();
    const mobile = sanitizeMobile(req.body?.mobile);

    if (!name || !isValidMobile(mobile)) {
      return res.status(400).json({
        success: false,
        message: 'Loader name and valid 10-digit Indian mobile number (starting with 6-9) are required.',
      });
    }

    const updated = await LoaderMaster.findByIdAndUpdate(
      req.params.id,
      { name, mobile },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Loader not found.' });
    }
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

async function deleteLoader(req, res, next) {
  try {
    const deleted = await LoaderMaster.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Loader not found.' });
    }
    return res.status(200).json({ success: true, message: 'Loader deleted from masters.' });
  } catch (err) {
    next(err);
  }
}

// --- DRIVERS ---
async function createDriver(req, res, next) {
  try {
    const name = String(req.body?.name || '').trim();
    const mobile = sanitizeMobile(req.body?.mobile);

    if (!name) {
      return res.status(400).json({ success: false, message: 'Driver name is required.' });
    }
    if (!isValidMobile(mobile)) {
      return res.status(400).json({
        success: false,
        message: 'Valid 10-digit Indian driver mobile number (starting with 6-9) is required.',
      });
    }

    const duplicate = await DriverMaster.findOne({
      name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      mobile,
    });
    if (duplicate) {
      return res.status(400).json({ success: false, message: 'Driver with this name and number already exists.' });
    }

    const created = await DriverMaster.create({ name, mobile, createdBy: req.user._id });
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
}

async function updateDriver(req, res, next) {
  try {
    const name = String(req.body?.name || '').trim();
    const mobile = sanitizeMobile(req.body?.mobile);

    if (!name || !isValidMobile(mobile)) {
      return res.status(400).json({
        success: false,
        message: 'Driver name and valid 10-digit Indian mobile number (starting with 6-9) are required.',
      });
    }

    const updated = await DriverMaster.findByIdAndUpdate(
      req.params.id,
      { name, mobile },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Driver not found.' });
    }
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

async function deleteDriver(req, res, next) {
  try {
    const deleted = await DriverMaster.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Driver not found.' });
    }
    return res.status(200).json({ success: true, message: 'Driver deleted from masters.' });
  } catch (err) {
    next(err);
  }
}

// --- VEHICLES ---
async function createVehicleMaster(req, res, next) {
  try {
    const vehicleType = String(req.body?.vehicleType || '').trim();
    const vehicleNumber = String(req.body?.vehicleNumber || '').trim().toUpperCase();
    const ownerName = String(req.body?.ownerName || '').trim();

    if (!vehicleType) {
      return res.status(400).json({ success: false, message: 'Vehicle type is required.' });
    }
    if (!vehicleNumber) {
      return res.status(400).json({ success: false, message: 'Vehicle number is required.' });
    }

    const duplicate = await VehicleMaster.findOne({ vehicleNumber });
    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: `Vehicle "${vehicleNumber}" already exists in masters.`,
      });
    }

    const created = await VehicleMaster.create({
      vehicleType,
      vehicleNumber,
      ownerName,
      createdBy: req.user._id,
    });
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
}

async function updateVehicleMaster(req, res, next) {
  try {
    const vehicleType = String(req.body?.vehicleType || '').trim();
    const vehicleNumber = String(req.body?.vehicleNumber || '').trim().toUpperCase();
    const ownerName = String(req.body?.ownerName || '').trim();

    if (!vehicleType || !vehicleNumber) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle type and vehicle number are required.',
      });
    }

    const updated = await VehicleMaster.findByIdAndUpdate(
      req.params.id,
      { vehicleType, vehicleNumber, ownerName },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Vehicle master not found.' });
    }
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

async function deleteVehicleMaster(req, res, next) {
  try {
    const deleted = await VehicleMaster.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Vehicle master not found.' });
    }
    return res.status(200).json({ success: true, message: 'Vehicle deleted from masters.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAllMasters,
  createArea,
  deleteArea,
  getShopsByArea,
  createShop,
  updateShop,
  deleteShop,
  createLoader,
  updateLoader,
  deleteLoader,
  createDriver,
  updateDriver,
  deleteDriver,
  createVehicleMaster,
  updateVehicleMaster,
  deleteVehicleMaster,
};
