const express = require('express');
const { body } = require('express-validator');
const {
  getRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
} = require('../controllers/restaurantController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', getRestaurants);
router.get('/:id', getRestaurantById);

router.post(
  '/',
  protect,
  authorizeRoles('admin', 'restaurant_manager'),
  [
    body('name').trim().notEmpty().withMessage('Restaurant name is required'),
    body('cuisine').trim().notEmpty().withMessage('Cuisine type is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
  ],
  handleValidation,
  createRestaurant
);

router.put(
  '/:id',
  protect,
  authorizeRoles('admin', 'restaurant_manager'),
  updateRestaurant
);

router.delete(
  '/:id',
  protect,
  authorizeRoles('admin', 'restaurant_manager'),
  deleteRestaurant
);

module.exports = router;
