const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const employeeController = require('../controllers/employee.controller');
const { authenticate, isAdminOrHR, isManagerOrAbove } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticate);

// Validation rules
const createEmployeeValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('firstName').notEmpty().trim().withMessage('First name required'),
  body('lastName').notEmpty().trim().withMessage('Last name required'),
  body('position').notEmpty().trim().withMessage('Position required'),
  body('departmentId').notEmpty().withMessage('Department required')
];

// Routes
router.get('/', isManagerOrAbove, employeeController.getAllEmployees);
router.get('/stats', isManagerOrAbove, employeeController.getEmployeeStats);
router.get('/:id', isManagerOrAbove, employeeController.getEmployee);
router.post('/', isAdminOrHR, createEmployeeValidation, employeeController.createEmployee);
router.put('/:id', isAdminOrHR, employeeController.updateEmployee);
router.delete('/:id', isAdminOrHR, employeeController.deleteEmployee);

module.exports = router;

