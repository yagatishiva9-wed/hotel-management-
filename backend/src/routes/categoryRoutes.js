const express = require('express');
const { body } = require('express-validator');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', getCategories);

router.post(
  '/',
  protect,
  authorizeRoles('admin', 'restaurant_manager'),
  [body('name').trim().notEmpty().withMessage('Category name is required')],
  handleValidation,
  createCategory
);

router.put(
  '/:id',
  protect,
  authorizeRoles('admin', 'restaurant_manager'),
  [body('name').optional().trim().notEmpty().withMessage('Category name cannot be empty')],
  handleValidation,
  updateCategory
);

router.delete('/:id', protect, authorizeRoles('admin', 'restaurant_manager'), deleteCategory);

module.exports = router;
