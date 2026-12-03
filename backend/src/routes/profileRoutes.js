const express = require('express');
const { getProfile, updateProfile } = require('../controllers/profileController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authenticate);
router.get('/', authorize('profile', 'view'), getProfile);
router.put('/', authorize('profile', 'edit'), updateProfile);

module.exports = router;
