const express = require('express');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authenticate);
router.get('/', authorize('settings', 'view'), getSettings);
router.put('/', authorize('settings', 'edit'), updateSettings);

module.exports = router;
