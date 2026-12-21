const express = require('express');
const { body } = require('express-validator');
const {
  generateInvoice,
  getMyInvoices,
  getAllInvoices,
  getInvoiceById,
} = require('../controllers/invoiceController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { INVOICE_TYPES } = require('../models');

const router = express.Router();

router.use(protect);

router.get('/my', getMyInvoices);
router.get('/', authorizeRoles('admin', 'receptionist', 'restaurant_manager'), getAllInvoices);
router.get('/:id', getInvoiceById);

router.post(
  '/generate',
  authorizeRoles('admin', 'receptionist', 'restaurant_manager', 'customer'),
  [
    body('invoiceType').isIn(INVOICE_TYPES).withMessage('Invalid invoiceType'),
    body('referenceId').isMongoId().withMessage('Valid referenceId is required'),
    body('manualDiscount').optional().isFloat({ min: 0 }).withMessage('Discount cannot be negative'),
  ],
  handleValidation,
  generateInvoice
);

module.exports = router;
