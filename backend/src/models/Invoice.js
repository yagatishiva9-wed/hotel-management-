const mongoose = require('mongoose');

const INVOICE_TYPES = ['room_booking', 'restaurant_order', 'room_service', 'combined'];
const INVOICE_PAYMENT_STATUSES = ['Unpaid', 'Paid', 'Refunded'];

const lineItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
    category: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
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
    invoiceType: {
      type: String,
      enum: INVOICE_TYPES,
      required: true,
    },
    roomBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoomBooking',
      default: null,
    },
    restaurantOrders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RestaurantOrder',
      },
    ],
    roomServiceRequests: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RoomServiceRequest',
      },
    ],
    lineItems: {
      type: [lineItemSchema],
      default: [],
    },
    subtotal: {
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
    taxRate: {
      type: Number,
      default: 5,
      min: 0,
    },
    cgstRate: {
      type: Number,
      default: 2.5,
      min: 0,
    },
    sgstRate: {
      type: Number,
      default: 2.5,
      min: 0,
    },
    taxAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    cgstAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    sgstAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: INVOICE_PAYMENT_STATUSES,
      default: 'Unpaid',
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      default: null,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

invoiceSchema.index({ user: 1, createdAt: -1 });
invoiceSchema.index({ roomBooking: 1 });

module.exports = {
  Invoice: mongoose.model('Invoice', invoiceSchema),
  INVOICE_TYPES,
  INVOICE_PAYMENT_STATUSES,
};
