const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Restaurant slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    cuisine: {
      type: String,
      required: [true, 'Cuisine type is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location inside property is required'],
      trim: true,
    },
    openingHours: {
      type: String,
      default: '12:00 PM – 11:00 PM',
      trim: true,
    },
    priceRange: {
      type: String,
      default: '₹₹₹',
      trim: true,
    },
    rating: {
      type: Number,
      default: 4.7,
      min: 1,
      max: 5,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    specialties: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

restaurantSchema.index({ isActive: 1, name: 1 });

module.exports = {
  Restaurant: mongoose.model('Restaurant', restaurantSchema),
};
