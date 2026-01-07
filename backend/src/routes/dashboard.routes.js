const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate, isManagerOrAbove } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticate);

// Dashboard routes (Manager and above)
router.get('/stats', isManagerOrAbove, dashboardController.getDashboardStats);
router.get('/activities', isManagerOrAbove, dashboardController.getRecentActivities);
router.get('/attendance-chart', isManagerOrAbove, dashboardController.getAttendanceChart);
router.get('/department-stats', isManagerOrAbove, dashboardController.getDepartmentStats);
router.get('/monthly-summary', isManagerOrAbove, dashboardController.getMonthlySummary);

module.exports = router;

