const mongoose = require('mongoose');

const TABLE_BOOKING_STATUSES = ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled'];

const tableBookingSchema = new mongoose.Schema(
  {
    reservationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      default: null,
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RestaurantTable',
      required: true,
    },
    reservationDate: {
      type: Date,
      required: [true, 'Reservation date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      trim: true,
    },
    partySize: {
      type: Number,
      required: [true, 'Party size is required'],
      min: [1, 'Party size must be at least 1'],
    },
    guestName: {
      type: String,
      required: true,
      trim: true,
    },
    guestPhone: {
      type: String,
      trim: true,
      default: '',
    },
    specialRequests: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: TABLE_BOOKING_STATUSES,
      default: 'Confirmed',
    },
  },
  { timestamps: true }
);

tableBookingSchema.index({ table: 1, reservationDate: 1, timeSlot: 1, status: 1 });
tableBookingSchema.index({ user: 1, createdAt: -1 });

module.exports = {
  TableBooking: mongoose.model('TableBooking', tableBookingSchema),
  TABLE_BOOKING_STATUSES,
};
