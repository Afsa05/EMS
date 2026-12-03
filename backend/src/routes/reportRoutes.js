const express = require('express');
const { getReports } = require('../controllers/reportController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authenticate);
router.get('/', authorize('reports', 'view'), getReports);

module.exports = router;
