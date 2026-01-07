const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const leaveController = require('../controllers/leave.controller');
const { authenticate, isAdminOrHR, isManagerOrAbove } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticate);

// Validation rules
const leaveRequestValidation = [
  body('type').isIn(['ANNUAL', 'SICK', 'PERSONAL', 'MATERNITY', 'PATERNITY', 'UNPAID', 'EMERGENCY'])
    .withMessage('Invalid leave type'),
  body('startDate').isISO8601().withMessage('Valid start date required'),
  body('endDate').isISO8601().withMessage('Valid end date required')
];

const updateStatusValidation = [
  body('status').isIn(['APPROVED', 'REJECTED']).withMessage('Status must be APPROVED or REJECTED')
];

// Employee routes
router.post('/', leaveRequestValidation, leaveController.requestLeave);
router.get('/my-leaves', leaveController.getMyLeaves);
router.get('/balance', leaveController.getLeaveBalance);
router.put('/:id/cancel', leaveController.cancelLeave);

// Admin/HR/Manager routes
router.get('/all', isManagerOrAbove, leaveController.getAllLeaves);
router.put('/:id/status', isManagerOrAbove, updateStatusValidation, leaveController.updateLeaveStatus);

module.exports = router;

