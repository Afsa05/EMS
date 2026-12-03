const express = require('express');
const {
  getUsers,
  getUserRoleOptions,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authenticate);

router.get('/roles-options', authorize('users', 'view'), getUserRoleOptions);
router.get('/', authorize('users', 'view'), getUsers);
router.post('/', authorize('users', 'create'), createUser);
router.put('/:id', authorize('users', 'edit'), updateUser);
router.delete('/:id', authorize('users', 'delete'), deleteUser);

module.exports = router;
