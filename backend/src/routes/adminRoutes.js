const express = require('express');
const { body } = require('express-validator');
const {
  getAllStaff,
  createStaff,
  updateStaff,
  deleteStaff,
  getCustomers,
  toggleCustomerStatus,
  getSettings,
  updateSettings,
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { STAFF_ROLES, STAFF_STATUSES } = require('../models');

const router = express.Router();

// Staff Management (Admin only)
router.get('/staff', protect, authorizeRoles('admin'), getAllStaff);
router.post(
  '/staff',
  protect,
  authorizeRoles('admin'),
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('role').isIn(STAFF_ROLES).withMessage('Invalid staff role'),
    body('employeeId').trim().notEmpty().withMessage('Employee ID is required'),
    body('department').trim().notEmpty().withMessage('Department is required'),
  ],
  handleValidation,
  createStaff
);
router.put(
  '/staff/:id',
  protect,
  authorizeRoles('admin'),
  [
    body('role').optional().isIn(STAFF_ROLES).withMessage('Invalid staff role'),
    body('status').optional().isIn(STAFF_STATUSES).withMessage('Invalid staff status'),
  ],
  handleValidation,
  updateStaff
);
router.delete('/staff/:id', protect, authorizeRoles('admin'), deleteStaff);

// Customer Management
router.get('/customers', protect, authorizeRoles('admin', 'receptionist'), getCustomers);
router.patch('/customers/:id/status', protect, authorizeRoles('admin'), toggleCustomerStatus);

// Platform Settings & Coupons
router.get('/settings', getSettings);
router.put(
  '/settings',
  protect,
  authorizeRoles('admin'),
  [
    body('taxRate').optional().isFloat({ min: 0, max: 50 }).withMessage('Tax rate must be 0 to 50'),
    body('cancellationCutoffHours')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Cancellation cutoff hours cannot be negative'),
  ],
  handleValidation,
  updateSettings
);

module.exports = router;
