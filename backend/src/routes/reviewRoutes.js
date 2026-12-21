const express = require('express');
const { body } = require('express-validator');
const { getReviews, createReview, deleteReview } = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { REVIEW_TARGET_TYPES } = require('../models');

const router = express.Router();

router.get('/', getReviews);

router.post(
  '/',
  protect,
  [
    body('targetType').isIn(REVIEW_TARGET_TYPES).withMessage('targetType must be room or food'),
    body('rating').isFloat({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').trim().isLength({ min: 3, max: 1000 }).withMessage('Comment is required'),
  ],
  handleValidation,
  createReview
);

router.delete('/:id', protect, deleteReview);

module.exports = router;
