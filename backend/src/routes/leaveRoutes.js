const express = require('express');
const {
  getLeaveSummary,
  getMyLeaves,
  getTeamLeaves,
  applyLeave,
  approveLeave,
  rejectLeave,
  cancelLeave,
  deleteLeave,
} = require('../controllers/leaveController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authenticate);

router.get('/summary', authorize('leaves', 'view'), getLeaveSummary);
router.get('/my', authorize('leaves', 'view'), getMyLeaves);
router.get('/team', authorize('leaves', 'view'), authorize('leaves', 'edit'), getTeamLeaves);
router.post('/', authorize('leaves', 'create'), applyLeave);
router.patch('/:id/approve', authorize('leaves', 'edit'), approveLeave);
router.patch('/:id/reject', authorize('leaves', 'edit'), rejectLeave);
router.patch('/:id/cancel', cancelLeave);
router.delete('/:id', authorize('leaves', 'delete'), deleteLeave);

module.exports = router;
