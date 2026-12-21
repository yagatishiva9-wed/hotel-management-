const express = require('express');
const { body } = require('express-validator');
const {
  createPaymentOrder,
  verifyPayment,
  simulateTestCheckout,
  markPaymentFailed,
  getMyPayments,
  getAllPayments,
} = require('../controllers/paymentController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { paymentLimiter } = require('../middleware/rateLimitMiddleware');
const { PAYMENT_REF_TYPES } = require('../models');

const router = express.Router();

router.use(protect);

router.post(
  '/create',
  paymentLimiter,
  [
    body('referenceType')
      .optional()
      .isIn(PAYMENT_REF_TYPES)
      .withMessage('Invalid payment referenceType'),
    body('referenceId').optional().isMongoId().withMessage('Valid referenceId is required'),
    body('invoiceId').optional().isMongoId().withMessage('Valid invoiceId is required'),
  ],
  handleValidation,
  createPaymentOrder
);

router.post(
  '/verify',
  paymentLimiter,
  [
    body('razorpay_order_id').trim().notEmpty().withMessage('razorpay_order_id is required'),
    body('razorpay_payment_id').trim().notEmpty().withMessage('razorpay_payment_id is required'),
    body('razorpay_signature').trim().notEmpty().withMessage('razorpay_signature is required'),
  ],
  handleValidation,
  verifyPayment
);

router.post(
  '/simulate-checkout',
  paymentLimiter,
  [
    body('razorpay_order_id').trim().notEmpty().withMessage('razorpay_order_id is required'),
    body('outcome').optional().isIn(['success', 'fail']).withMessage('Invalid outcome'),
  ],
  handleValidation,
  simulateTestCheckout
);

router.post('/:id/fail', markPaymentFailed);
router.get('/my', getMyPayments);
router.get('/', authorizeRoles('admin', 'receptionist', 'restaurant_manager'), getAllPayments);

module.exports = router;
