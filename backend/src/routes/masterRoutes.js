const express = require('express');
const {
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
} = require('../controllers/masterController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', getAllMasters);

router.post('/areas', createArea);
router.delete('/areas/:id', deleteArea);

router.get('/shops', getShopsByArea);
router.post('/shops', createShop);
router.put('/shops/:id', updateShop);
router.delete('/shops/:id', deleteShop);

router.post('/loaders', createLoader);
router.put('/loaders/:id', updateLoader);
router.delete('/loaders/:id', deleteLoader);

router.post('/drivers', createDriver);
router.put('/drivers/:id', updateDriver);
router.delete('/drivers/:id', deleteDriver);

router.post('/vehicles', createVehicleMaster);
router.put('/vehicles/:id', updateVehicleMaster);
router.delete('/vehicles/:id', deleteVehicleMaster);

module.exports = router;
