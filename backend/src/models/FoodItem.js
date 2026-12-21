const mongoose = require('mongoose');

const SPICE_LEVELS = ['None', 'Mild', 'Medium', 'Hot'];

const foodItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Food item name is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [1, 'Price must be positive'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    image: {
      type: String,
      default: '',
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isVegetarian: {
      type: Boolean,
      default: false,
    },
    spiceLevel: {
      type: String,
      enum: SPICE_LEVELS,
      default: 'Mild',
    },
    preparationTimeMinutes: {
      type: Number,
      default: 20,
      min: 1,
    },
    tags: {
      type: [String],
      default: [],
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

foodItemSchema.index({ category: 1, isAvailable: 1 });
foodItemSchema.index({ name: 'text', description: 'text' });

module.exports = {
  FoodItem: mongoose.model('FoodItem', foodItemSchema),
  SPICE_LEVELS,
};
