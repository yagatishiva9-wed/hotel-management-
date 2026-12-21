const express = require('express');
const { body } = require('express-validator');
const {
  createOrder,
  getAllOrders,
  getMyOrders,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { ORDER_STATUSES, ORDER_TYPES } = require('../models');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  authorizeRoles('customer', 'admin', 'restaurant_manager', 'receptionist'),
  [
    body('orderType').optional().isIn(ORDER_TYPES).withMessage('Invalid order type'),
    body('items').optional().isArray().withMessage('Items must be an array'),
  ],
  handleValidation,
  createOrder
);

router.get('/my', getMyOrders);

router.get(
  '/',
  authorizeRoles('admin', 'restaurant_manager', 'kitchen_staff', 'receptionist'),
  getAllOrders
);

router.put(
  '/:id/status',
  authorizeRoles('admin', 'restaurant_manager', 'kitchen_staff', 'receptionist', 'customer'),
  [body('status').isIn(ORDER_STATUSES).withMessage('Invalid order status')],
  handleValidation,
  updateOrderStatus
);

module.exports = router;
