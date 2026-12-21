const express = require('express');
const { body } = require('express-validator');
const {
  getFoods,
  getFoodById,
  createFood,
  updateFood,
  deleteFood,
} = require('../controllers/foodController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { SPICE_LEVELS } = require('../models');

const router = express.Router();

router.get('/', getFoods);
router.get('/:id', getFoodById);

router.post(
  '/',
  protect,
  authorizeRoles('admin', 'restaurant_manager'),
  [
    body('name').trim().notEmpty().withMessage('Food name is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('price').isFloat({ min: 1 }).withMessage('Price must be positive'),
    body('category').isMongoId().withMessage('Valid category is required'),
    body('spiceLevel').optional().isIn(SPICE_LEVELS).withMessage('Invalid spice level'),
  ],
  handleValidation,
  createFood
);

router.put(
  '/:id',
  protect,
  authorizeRoles('admin', 'restaurant_manager'),
  [
    body('price').optional().isFloat({ min: 1 }).withMessage('Price must be positive'),
    body('category').optional().isMongoId().withMessage('Valid category is required'),
    body('spiceLevel').optional().isIn(SPICE_LEVELS).withMessage('Invalid spice level'),
  ],
  handleValidation,
  updateFood
);

router.delete('/:id', protect, authorizeRoles('admin', 'restaurant_manager'), deleteFood);

module.exports = router;
