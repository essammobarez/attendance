const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const departmentController = require('../controllers/department.controller');
const { authenticate, isAdminOrHR } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticate);

// Validation rules
const departmentValidation = [
  body('name').notEmpty().trim().withMessage('Department name required')
];

// Routes
router.get('/', departmentController.getAllDepartments);
router.get('/:id', departmentController.getDepartment);
router.post('/', isAdminOrHR, departmentValidation, departmentController.createDepartment);
router.put('/:id', isAdminOrHR, departmentController.updateDepartment);
router.delete('/:id', isAdminOrHR, departmentController.deleteDepartment);

module.exports = router;

