const mongoose = require('mongoose');

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Served', 'Cancelled'];
const ORDER_TYPES = ['dine_in', 'takeaway', 'room_service'];
const ORDER_PAYMENT_STATUSES = ['Unpaid', 'Paid', 'Refunded'];

const orderItemSchema = new mongoose.Schema(
  {
    foodItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodItem',
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const restaurantOrderSchema = new mongoose.Schema(
  {
    orderNumber: {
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
    orderType: {
      type: String,
      enum: ORDER_TYPES,
      default: 'dine_in',
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RestaurantTable',
      default: null,
    },
    roomBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoomBooking',
      default: null,
    },
    items: {
      type: [orderItemSchema],
      validate: [(val) => val.length > 0, 'Order must contain at least one item'],
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    location: {
      type: String,
      trim: true,
      default: 'mumbai',
    },
    taxRate: {
      type: Number,
      default: 5,
      min: 0,
    },
    taxAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    couponCode: {
      type: String,
      trim: true,
      default: '',
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Pending',
    },
    paymentStatus: {
      type: String,
      enum: ORDER_PAYMENT_STATUSES,
      default: 'Unpaid',
    },
    specialInstructions: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

restaurantOrderSchema.index({ status: 1, createdAt: -1 });
restaurantOrderSchema.index({ user: 1, createdAt: -1 });
restaurantOrderSchema.index({ roomBooking: 1 });

module.exports = {
  RestaurantOrder: mongoose.model('RestaurantOrder', restaurantOrderSchema),
  ORDER_STATUSES,
  ORDER_TYPES,
  ORDER_PAYMENT_STATUSES,
};
