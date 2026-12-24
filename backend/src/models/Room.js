const mongoose = require('mongoose');

const ROOM_CATEGORIES = ['Single', 'Double', 'Deluxe', 'Family'];
const ROOM_STATUSES = ['available', 'occupied', 'cleaning', 'maintenance', 'reserved'];

const roomSchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Room title is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ROOM_CATEGORIES,
      required: [true, 'Room category is required'],
    },
    description: {
      type: String,
      required: [true, 'Room description is required'],
      trim: true,
    },
    nightlyPrice: {
      type: Number,
      required: [true, 'Nightly price is required'],
      min: [1, 'Nightly price must be positive'],
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [10, 'Capacity cannot exceed 10'],
    },
    floor: {
      type: Number,
      default: 1,
      min: 0,
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ROOM_STATUSES,
      default: 'available',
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
    bookingLockToken: {
      type: String,
      default: null,
      select: false,
    },
    bookingLockUntil: {
      type: Date,
      default: null,
      select: false,
    },
  },
  { timestamps: true }
);

roomSchema.index({ category: 1, status: 1 });
roomSchema.index({ nightlyPrice: 1 });

module.exports = {
  Room: mongoose.model('Room', roomSchema),
  ROOM_CATEGORIES,
  ROOM_STATUSES,
};
