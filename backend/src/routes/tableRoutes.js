const express = require('express');
const { body } = require('express-validator');
const {
  getTables,
  createTable,
  updateTable,
  deleteTable,
  bookTable,
  getMyTableBookings,
  getAllTableBookings,
  updateTableBookingStatus,
} = require('../controllers/tableController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { TABLE_LOCATIONS, TABLE_STATUSES, TABLE_BOOKING_STATUSES } = require('../models');

const router = express.Router();

router.get('/', getTables);

router.post(
  '/book',
  protect,
  [
    body('restaurantId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid restaurantId'),
    body('tableId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid tableId'),
    body('reservationDate').isISO8601().withMessage('Valid reservationDate is required'),
    body('timeSlot').trim().notEmpty().withMessage('Time slot is required'),
    body('partySize').isInt({ min: 1, max: 20 }).withMessage('Party size must be 1 to 20'),
  ],
  handleValidation,
  bookTable
);

router.get('/bookings/my', protect, getMyTableBookings);

router.get(
  '/bookings',
  protect,
  authorizeRoles('admin', 'restaurant_manager', 'receptionist'),
  getAllTableBookings
);

router.put(
  '/bookings/:id/status',
  protect,
  [body('status').isIn(TABLE_BOOKING_STATUSES).withMessage('Invalid reservation status')],
  handleValidation,
  updateTableBookingStatus
);

router.post(
  '/',
  protect,
  authorizeRoles('admin', 'restaurant_manager'),
  [
    body('tableNumber').trim().notEmpty().withMessage('Table number is required'),
    body('capacity').isInt({ min: 1, max: 20 }).withMessage('Capacity must be 1 to 20'),
    body('location').optional().isIn(TABLE_LOCATIONS).withMessage('Invalid location'),
    body('status').optional().isIn(TABLE_STATUSES).withMessage('Invalid status'),
  ],
  handleValidation,
  createTable
);

router.put(
  '/:id',
  protect,
  authorizeRoles('admin', 'restaurant_manager'),
  [
    body('capacity').optional().isInt({ min: 1, max: 20 }).withMessage('Capacity must be 1 to 20'),
    body('location').optional().isIn(TABLE_LOCATIONS).withMessage('Invalid location'),
    body('status').optional().isIn(TABLE_STATUSES).withMessage('Invalid status'),
  ],
  handleValidation,
  updateTable
);

router.delete('/:id', protect, authorizeRoles('admin', 'restaurant_manager'), deleteTable);

module.exports = router;
