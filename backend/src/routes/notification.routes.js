const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notification.controller');
const { authenticate, isAdminOrHR } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticate);

// User routes
router.get('/', notificationController.getNotifications);
router.put('/:id/read', notificationController.markAsRead);
router.put('/read-all', notificationController.markAllAsRead);
router.delete('/:id', notificationController.deleteNotification);

// Admin routes
router.post('/send', isAdminOrHR, notificationController.sendNotification);

module.exports = router;

