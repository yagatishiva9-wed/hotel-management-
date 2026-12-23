const mongoose = require('mongoose');

const TABLE_LOCATIONS = ['Main Dining', 'Patio', 'Private Lounge', 'Rooftop'];
const TABLE_STATUSES = ['available', 'reserved', 'occupied', 'maintenance'];

const restaurantTableSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      default: null,
    },
    tableNumber: {
      type: String,
      required: [true, 'Table number is required'],
      unique: true,
      trim: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Table capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [20, 'Capacity cannot exceed 20'],
    },
    location: {
      type: String,
      enum: TABLE_LOCATIONS,
      default: 'Main Dining',
    },
    status: {
      type: String,
      enum: TABLE_STATUSES,
      default: 'available',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

restaurantTableSchema.index({ restaurant: 1, status: 1, capacity: 1 });
restaurantTableSchema.index({ status: 1, capacity: 1 });

module.exports = {
  RestaurantTable: mongoose.model('RestaurantTable', restaurantTableSchema),
  TABLE_LOCATIONS,
  TABLE_STATUSES,
};
