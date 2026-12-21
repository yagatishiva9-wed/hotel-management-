const express = require('express');
const { body } = require('express-validator');
const {
  getRooms,
  checkAvailability,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
} = require('../controllers/roomController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { ROOM_CATEGORIES, ROOM_STATUSES } = require('../models');

const router = express.Router();

router.get('/', getRooms);
router.get('/availability', checkAvailability);
router.get('/:id', getRoomById);

router.post(
  '/',
  protect,
  authorizeRoles('admin', 'receptionist'),
  [
    body('roomNumber').trim().notEmpty().withMessage('Room number is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('category').isIn(ROOM_CATEGORIES).withMessage('Invalid room category'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('nightlyPrice').isFloat({ min: 1 }).withMessage('Nightly price must be positive'),
    body('capacity').isInt({ min: 1, max: 10 }).withMessage('Capacity must be between 1 and 10'),
    body('status').optional().isIn(ROOM_STATUSES).withMessage('Invalid room status'),
  ],
  handleValidation,
  createRoom
);

router.put(
  '/:id',
  protect,
  authorizeRoles('admin', 'receptionist'),
  [
    body('category').optional().isIn(ROOM_CATEGORIES).withMessage('Invalid room category'),
    body('nightlyPrice').optional().isFloat({ min: 1 }).withMessage('Nightly price must be positive'),
    body('capacity').optional().isInt({ min: 1, max: 10 }).withMessage('Capacity must be 1 to 10'),
    body('status').optional().isIn(ROOM_STATUSES).withMessage('Invalid room status'),
  ],
  handleValidation,
  updateRoom
);

router.delete('/:id', protect, authorizeRoles('admin'), deleteRoom);

module.exports = router;
