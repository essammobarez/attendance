const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settings.controller');
const { authenticate, isAdminOrHR } = require('../middleware/auth.middleware');

// Public route - get work time settings (for attendance calculation)
router.get('/work-time', authenticate, settingsController.getWorkTimeSettings);

// Admin/HR routes
router.get('/', authenticate, isAdminOrHR, settingsController.getSettings);
router.put('/', authenticate, isAdminOrHR, settingsController.updateSettings);

module.exports = router;

