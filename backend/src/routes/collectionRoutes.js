const express = require('express');
const {
  createShopCollection,
  updateShopDetails,
  submitMaterialCollection,
  getCollectionById,
  listCollectionsByVehicle,
  deleteShopCollection,
} = require('../controllers/collectionController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.post('/', createShopCollection);
router.get('/vehicle/:recordId', listCollectionsByVehicle);
router.get('/:collectionId', getCollectionById);
router.put('/:collectionId/shop', updateShopDetails);
router.put('/:collectionId/materials', submitMaterialCollection);
router.delete('/:collectionId', deleteShopCollection);

module.exports = router;
