const mongoose = require('mongoose');

const SERVICE_TYPES = [
  'housekeeping',
  'extra_towels',
  'laundry',
  'maintenance',
  'food_delivery',
  'other',
];
const SERVICE_STATUSES = ['Pending', 'In Progress', 'Completed', 'Cancelled'];

const roomServiceRequestSchema = new mongoose.Schema(
  {
    requestNumber: {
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
    roomBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoomBooking',
      required: true,
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    serviceType: {
      type: String,
      enum: SERVICE_TYPES,
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    chargeAmount: {
      type: Number,
      default: 0,
      min: [0, 'Charge amount cannot be negative'],
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Paid'],
      default: 'Unpaid',
    },
    status: {
      type: String,
      enum: SERVICE_STATUSES,
      default: 'Pending',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    completedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

roomServiceRequestSchema.index({ roomBooking: 1, status: 1 });
roomServiceRequestSchema.index({ user: 1, createdAt: -1 });

module.exports = {
  RoomServiceRequest: mongoose.model('RoomServiceRequest', roomServiceRequestSchema),
  SERVICE_TYPES,
  SERVICE_STATUSES,
};
