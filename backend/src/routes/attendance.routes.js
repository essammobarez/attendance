const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendance.controller');
const { authenticate, isAdminOrHR, isManagerOrAbove } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticate);

// Employee routes
router.post('/check-in', attendanceController.checkIn);
router.post('/check-out', attendanceController.checkOut);
router.get('/today', attendanceController.getTodayStatus);
router.get('/my-attendance', attendanceController.getMyAttendance);
router.get('/summary', attendanceController.getAttendanceSummary);

// Admin/HR routes
router.get('/all', isManagerOrAbove, attendanceController.getAllAttendance);
router.get('/today-all', isAdminOrHR, attendanceController.getTodayAllAttendance);
router.get('/date-all', isAdminOrHR, attendanceController.getDateAllAttendance);
router.post('/manual', isAdminOrHR, attendanceController.createManualAttendance);
router.post('/admin-checkin/:employeeId', isAdminOrHR, attendanceController.adminCheckIn);
router.post('/admin-checkout/:employeeId', isAdminOrHR, attendanceController.adminCheckOut);
router.post('/admin-absent/:employeeId', isAdminOrHR, attendanceController.adminMarkAbsent);

module.exports = router;

