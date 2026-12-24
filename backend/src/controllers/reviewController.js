const { Review, Room, FoodItem } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');

const recalculateRating = async (targetType, targetId) => {
  const matchField = targetType === 'room' ? 'room' : 'foodItem';
  const stats = await Review.aggregate([
    { $match: { targetType, [matchField]: targetId, isApproved: true } },
    {
      $group: {
        _id: null,
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const averageRating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const reviewCount = stats[0] ? stats[0].count : 0;

  const Model = targetType === 'room' ? Room : FoodItem;
  await Model.findByIdAndUpdate(targetId, { averageRating, reviewCount });
};

const getReviews = async (req, res, next) => {
  try {
    const { targetType, roomId, foodItemId } = req.query;
    const filter = {};
    if (targetType) filter.targetType = targetType;
    if (roomId) filter.room = roomId;
    if (foodItemId) filter.foodItem = foodItemId;

    const reviews = await Review.find(filter)
      .populate('user', 'name avatar')
      .populate('room', 'roomNumber title category')
      .populate('foodItem', 'name price image')
      .sort({ rating: -1, createdAt: -1 });

    return sendSuccess(res, reviews, 'Reviews retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const createReview = async (req, res, next) => {
  try {
    const { targetType, roomId, foodItemId, rating, title = '', comment } = req.body;

    if (targetType === 'room') {
      if (!roomId) return next(new AppError('roomId is required for room reviews.', 400));
      const room = await Room.findById(roomId);
      if (!room) return next(new AppError('Room not found.', 404));
    } else if (targetType === 'food') {
      if (!foodItemId) return next(new AppError('foodItemId is required for food reviews.', 400));
      const food = await FoodItem.findById(foodItemId);
      if (!food) return next(new AppError('Food item not found.', 404));
    } else {
      return next(new AppError('targetType must be room or food.', 400));
    }

    const review = await Review.create({
      user: req.user._id,
      targetType,
      room: targetType === 'room' ? roomId : null,
      foodItem: targetType === 'food' ? foodItemId : null,
      rating: Number(rating),
      title: title.trim(),
      comment: comment.trim(),
    });

    await recalculateRating(targetType, targetType === 'room' ? review.room : review.foodItem);

    const populated = await Review.findById(review._id)
      .populate('user', 'name avatar')
      .populate('room', 'roomNumber title')
      .populate('foodItem', 'name');

    return sendSuccess(res, populated, 'Review submitted successfully', 201);
  } catch (err) {
    next(err);
  }
};

const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return next(new AppError('Review not found.', 404));
    }

    if (
      req.user.role !== 'admin' &&
      String(review.user) !== String(req.user._id)
    ) {
      return next(new AppError('Access denied.', 403));
    }

    const { targetType, room, foodItem } = review;
    await Review.findByIdAndDelete(req.params.id);
    await recalculateRating(targetType, targetType === 'room' ? room : foodItem);

    return sendSuccess(res, null, 'Review deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { getReviews, createReview, deleteReview };
