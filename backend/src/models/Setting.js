const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    minOrderAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxDiscountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    taxRate: {
      type: Number,
      default: 12,
      min: 0,
      max: 50,
    },
    cancellationCutoffHours: {
      type: Number,
      default: 24,
      min: 0,
    },
    invoiceSequence: {
      type: Number,
      default: 0,
    },
    bookingSequence: {
      type: Number,
      default: 0,
    },
    orderSequence: {
      type: Number,
      default: 0,
    },
    reservationSequence: {
      type: Number,
      default: 0,
    },
    serviceSequence: {
      type: Number,
      default: 0,
    },
    coupons: {
      type: [couponSchema],
      default: [
        {
          code: 'WELCOME10',
          discountType: 'percentage',
          discountValue: 10,
          minOrderAmount: 500,
          maxDiscountAmount: 1500,
          isActive: true,
        },
        {
          code: 'STAY500',
          discountType: 'fixed',
          discountValue: 500,
          minOrderAmount: 3000,
          maxDiscountAmount: 500,
          isActive: true,
        },
      ],
    },
  },
  { timestamps: true }
);

module.exports = {
  Setting: mongoose.model('Setting', settingSchema),
};
