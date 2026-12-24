const express = require('express');
const { body } = require('express-validator');
const {
  createRoomService,
  getMyRoomServices,
  getAllRoomServices,
  updateRoomService,
  getRoomBoard,
  updateRoomStatus,
} = require('../controllers/roomServiceController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { SERVICE_TYPES, SERVICE_STATUSES } = require('../models');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  authorizeRoles('customer', 'receptionist', 'admin'),
  [
    body('roomBookingId').isMongoId().withMessage('Valid roomBookingId is required'),
    body('serviceType').isIn(SERVICE_TYPES).withMessage('Invalid room service type'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('chargeAmount').optional().isFloat({ min: 0 }).withMessage('Charge amount cannot be negative'),
  ],
  handleValidation,
  createRoomService
);

router.get('/my', getMyRoomServices);
router.get('/rooms', authorizeRoles('admin', 'receptionist'), getRoomBoard);
router.put(
  '/rooms/:id/status',
  authorizeRoles('admin', 'receptionist'),
  [
    body('status')
      .isIn(['available', 'occupied', 'cleaning', 'reserved'])
      .withMessage('Invalid room status'),
  ],
  handleValidation,
  updateRoomStatus
);
router.get('/', authorizeRoles('admin', 'receptionist'), getAllRoomServices);

router.put(
  '/:id',
  authorizeRoles('admin', 'receptionist'),
  [
    body('status').optional().isIn(SERVICE_STATUSES).withMessage('Invalid service status'),
    body('chargeAmount').optional().isFloat({ min: 0 }).withMessage('Charge amount cannot be negative'),
  ],
  handleValidation,
  updateRoomService
);

module.exports = router;
