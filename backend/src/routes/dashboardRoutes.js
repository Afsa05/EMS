const express = require('express');
const { getDashboardStats } = require('../controllers/dashboardController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authenticate);
router.get('/', authorize('dashboard', 'view'), getDashboardStats);

module.exports = router;
