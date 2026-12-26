const express = require('express');
const { status, syncNow, download } = require('../controllers/excelController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/status', status);
router.post('/sync', syncNow);
router.get('/download', download);

module.exports = router;

