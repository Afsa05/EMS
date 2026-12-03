const express = require('express');
const {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
} = require('../controllers/roleController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authenticate);

router.get('/', authorize('roles', 'view'), getRoles);
router.post('/', authorize('roles', 'create'), createRole);
router.put('/:id', authorize('roles', 'edit'), updateRole);
router.delete('/:id', authorize('roles', 'delete'), deleteRole);

module.exports = router;
