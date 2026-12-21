const mongoose = require('mongoose');

const PAYMENT_STATUSES = ['Created', 'Paid', 'Failed', 'Refunded'];
const PAYMENT_REF_TYPES = ['room_booking', 'restaurant_order', 'combined_bill', 'room_service'];

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    referenceType: {
      type: String,
      enum: PAYMENT_REF_TYPES,
      required: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    invoice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Invoice',
      default: null,
    },
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      default: '',
    },
    razorpaySignature: {
      type: String,
      trim: true,
      default: '',
    },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Payment amount must be positive'],
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Created',
    },
    method: {
      type: String,
      default: 'razorpay',
    },
    failureReason: {
      type: String,
      default: '',
    },
    paidAt: {
      type: Date,
    },
    refundedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ referenceType: 1, referenceId: 1 });

module.exports = {
  Payment: mongoose.model('Payment', paymentSchema),
  PAYMENT_STATUSES,
  PAYMENT_REF_TYPES,
};
