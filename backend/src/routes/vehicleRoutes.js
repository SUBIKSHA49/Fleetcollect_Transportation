const express = require('express');
const {
  getActiveTrip,
  releaseLock,
  changeTripArea,
  createVehicleRegistration,
  updateVehicleRegistration,
  saveTripExpenses,
  getVehicleByRecordId,
  listVehicles,
  getDashboardStats,
} = require('../controllers/vehicleController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/active/today', getActiveTrip);
router.get('/stats', getDashboardStats);
router.get('/', listVehicles);
router.post('/', createVehicleRegistration);
router.post('/:recordId/release-lock', releaseLock);
router.patch('/:recordId/area', changeTripArea);
router.get('/:recordId', getVehicleByRecordId);
router.put('/:recordId', updateVehicleRegistration);
router.put('/:recordId/expenses', saveTripExpenses);

module.exports = router;
