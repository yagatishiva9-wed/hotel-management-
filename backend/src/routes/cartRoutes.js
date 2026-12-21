const express = require('express');
const { body } = require('express-validator');
const {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
} = require('../controllers/cartController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getCart);

router.post(
  '/items',
  [
    body('foodItemId').isMongoId().withMessage('Valid foodItemId is required'),
    body('quantity').optional().isInt({ min: 1, max: 50 }).withMessage('Quantity must be 1 to 50'),
  ],
  handleValidation,
  addCartItem
);

router.put(
  '/items/:foodItemId',
  [body('quantity').optional().isInt({ min: 0, max: 50 }).withMessage('Quantity must be 0 to 50')],
  handleValidation,
  updateCartItem
);

router.delete('/items/:foodItemId', removeCartItem);
router.delete('/', clearCart);

module.exports = router;
