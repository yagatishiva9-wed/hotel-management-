const express = require('express');
const { body } = require('express-validator');
const {
  createBooking,
  getAllBookings,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
} = require('../controllers/bookingController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { BOOKING_STATUSES } = require('../models');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  authorizeRoles('customer', 'receptionist', 'admin'),
  [
    body('roomId').isMongoId().withMessage('Valid roomId is required'),
    body('checkIn').isISO8601().withMessage('Valid check-in date is required'),
    body('checkOut').isISO8601().withMessage('Valid check-out date is required'),
    body('guests').isInt({ min: 1, max: 10 }).withMessage('Guests must be between 1 and 10'),
  ],
  handleValidation,
  createBooking
);

router.get('/my', getMyBookings);
router.get('/', authorizeRoles('admin', 'receptionist'), getAllBookings);
router.get('/:id', getBookingById);

router.put(
  '/:id/status',
  authorizeRoles('admin', 'receptionist'),
  [
    body('status').isIn(BOOKING_STATUSES).withMessage('Invalid booking status'),
    body('cancelReason').optional().isString().trim(),
  ],
  handleValidation,
  updateBookingStatus
);

router.delete('/:id', cancelBooking);

module.exports = router;
