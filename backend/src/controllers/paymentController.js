const crypto = require('crypto');
const env = require('../config/env');
const { getRazorpayClient, hasLiveTestKeys } = require('../config/razorpay');
const {
  Payment,
  RoomBooking,
  RestaurantOrder,
  RoomServiceRequest,
  Invoice,
} = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { roundCurrency } = require('../utils/pricing');
const { buildInvoiceForTarget } = require('./invoiceController');
const { transitionBookingStatusAtomic } = require('../services/bookingService');

const computeSignature = (orderId, paymentId) =>
  crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

const safeTimingCompare = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
};

const createPaymentOrder = async (req, res, next) => {
  try {
    const { referenceType, referenceId, invoiceId, couponCode } = req.body;

    let invoice = null;
    let expectedAmount = 0;
    let resolvedRefType = referenceType;
    let resolvedRefId = referenceId;

    if (invoiceId) {
      invoice = await Invoice.findById(invoiceId);
      if (!invoice) {
        return next(new AppError('Invoice not found.', 404));
      }
      if (
        req.user.role === 'customer' &&
        String(invoice.user) !== String(req.user._id)
      ) {
        return next(new AppError('Access denied.', 403));
      }
      if (invoice.paymentStatus === 'Paid') {
        return next(new AppError('This invoice is already paid.', 400));
      }
      expectedAmount = invoice.totalAmount;
      resolvedRefType =
        invoice.invoiceType === 'combined' ? 'combined_bill' : invoice.invoiceType;
      resolvedRefId =
        invoice.roomBooking ||
        invoice.restaurantOrders[0] ||
        invoice.roomServiceRequests[0] ||
        invoice._id;
    } else {
      const targetInvoiceType =
        referenceType === 'combined_bill' ? 'combined' : referenceType;

      if (referenceType === 'room_booking') {
        const booking = await RoomBooking.findById(referenceId);
        if (!booking) return next(new AppError('Room booking not found.', 404));
        if (booking.status === 'Cancelled') {
          return next(new AppError('Cannot pay for a cancelled booking.', 400));
        }
        if (booking.paymentStatus === 'Paid') {
          return next(new AppError('Booking is already paid.', 400));
        }
      } else if (referenceType === 'restaurant_order') {
        const order = await RestaurantOrder.findById(referenceId);
        if (!order) return next(new AppError('Restaurant order not found.', 404));
        if (order.status === 'Cancelled') {
          return next(new AppError('Cannot pay for a cancelled order.', 400));
        }
        if (order.paymentStatus === 'Paid') {
          return next(new AppError('Order is already paid.', 400));
        }
      } else if (referenceType === 'room_service') {
        const rs = await RoomServiceRequest.findById(referenceId);
        if (!rs) return next(new AppError('Room service request not found.', 404));
        if (rs.paymentStatus === 'Paid') {
          return next(new AppError('Room service request is already paid.', 400));
        }
      }

      invoice = await buildInvoiceForTarget({
        invoiceType: targetInvoiceType,
        referenceId,
        couponCode,
        actorUser: req.user,
      });
      expectedAmount = invoice.totalAmount;
    }

    expectedAmount = roundCurrency(expectedAmount);
    if (expectedAmount <= 0) {
      return next(new AppError('Payment amount must be greater than zero.', 400));
    }

    const amountInPaise = Math.round(expectedAmount * 100);
    const rzpClient = getRazorpayClient();

    let razorpayOrder;
    let isSimulatedTestMode = false;

    if (rzpClient) {
      razorpayOrder = await rzpClient.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: invoice.invoiceNumber,
        notes: {
          referenceType: resolvedRefType,
          referenceId: String(resolvedRefId),
          invoiceId: String(invoice._id),
        },
      });
    } else {
      isSimulatedTestMode = true;
      razorpayOrder = {
        id: `order_test_${crypto.randomBytes(8).toString('hex')}`,
        amount: amountInPaise,
        currency: 'INR',
        receipt: invoice.invoiceNumber,
        status: 'created',
      };
    }

    const payment = await Payment.create({
      user: invoice.user._id || invoice.user,
      referenceType: resolvedRefType,
      referenceId: resolvedRefId,
      invoice: invoice._id,
      razorpayOrderId: razorpayOrder.id,
      amount: expectedAmount,
      currency: 'INR',
      status: 'Created',
    });

    return sendSuccess(
      res,
      {
        payment,
        invoice,
        razorpayOrder,
        keyId: env.razorpayKeyId,
        isSimulatedTestMode,
      },
      'Payment order created successfully',
      201
    );
  } catch (err) {
    next(err);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (!payment) {
      return next(new AppError('Payment record not found for this Razorpay order.', 404));
    }

    if (
      req.user.role === 'customer' &&
      String(payment.user) !== String(req.user._id)
    ) {
      return next(new AppError('Access denied.', 403));
    }

    if (payment.status === 'Paid') {
      const invoice = await Invoice.findById(payment.invoice);
      return sendSuccess(res, { payment, invoice }, 'Payment already verified');
    }

    // 1. Server-side HMAC-SHA256 signature verification
    const expectedSignature = computeSignature(razorpay_order_id, razorpay_payment_id);
    if (!safeTimingCompare(expectedSignature, razorpay_signature)) {
      payment.status = 'Failed';
      payment.failureReason = 'Invalid Razorpay HMAC-SHA256 signature';
      await payment.save();
      return next(new AppError('Payment verification failed: invalid signature.', 400));
    }

    // 2. Server-side status verification with Razorpay API when live test keys are active
    const rzpClient = getRazorpayClient();
    if (rzpClient && hasLiveTestKeys()) {
      const rzpPayment = await rzpClient.payments.fetch(razorpay_payment_id);
      const validStatuses = ['captured', 'authorized'];
      if (
        !rzpPayment ||
        !validStatuses.includes(rzpPayment.status) ||
        rzpPayment.order_id !== razorpay_order_id ||
        Number(rzpPayment.amount) !== Math.round(payment.amount * 100)
      ) {
        payment.status = 'Failed';
        payment.failureReason = 'Razorpay server-side payment status or amount mismatch';
        await payment.save();
        return next(
          new AppError('Payment verification failed: Razorpay payment not confirmed.', 400)
        );
      }
      payment.method = rzpPayment.method || 'razorpay';
    }

    // 3. Mark payment Paid & synchronize linked entities
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.status = 'Paid';
    payment.paidAt = new Date();
    await payment.save();

    let invoice = null;
    if (payment.invoice) {
      invoice = await Invoice.findById(payment.invoice);
      if (invoice) {
        invoice.paymentStatus = 'Paid';
        invoice.payment = payment._id;
        await invoice.save();

        if (invoice.roomBooking) {
          const booking = await RoomBooking.findById(invoice.roomBooking);
          if (booking) {
            booking.paymentStatus = 'Paid';
            await booking.save();
            if (booking.status === 'Pending') {
              await transitionBookingStatusAtomic({
                bookingId: booking._id,
                targetStatus: 'Confirmed',
                actorUser: req.user,
              });
            }
          }
        }
        if (invoice.restaurantOrders?.length > 0) {
          await RestaurantOrder.updateMany(
            { _id: { $in: invoice.restaurantOrders } },
            { $set: { paymentStatus: 'Paid' } }
          );
        }
        if (invoice.roomServiceRequests?.length > 0) {
          await RoomServiceRequest.updateMany(
            { _id: { $in: invoice.roomServiceRequests } },
            { $set: { paymentStatus: 'Paid' } }
          );
        }
      }
    }

    // Also update direct reference if invoice wasn't populated with it
    if (payment.referenceType === 'room_booking') {
      await RoomBooking.updateOne(
        { _id: payment.referenceId },
        { $set: { paymentStatus: 'Paid' } }
      );
    } else if (payment.referenceType === 'restaurant_order') {
      await RestaurantOrder.updateOne(
        { _id: payment.referenceId },
        { $set: { paymentStatus: 'Paid' } }
      );
    } else if (payment.referenceType === 'room_service') {
      await RoomServiceRequest.updateOne(
        { _id: payment.referenceId },
        { $set: { paymentStatus: 'Paid' } }
      );
    }

    return sendSuccess(res, { payment, invoice }, 'Payment verified and recorded successfully');
  } catch (err) {
    next(err);
  }
};

// Local test-mode helper when real Razorpay keys are not configured (generates valid server-side HMAC for simulated Razorpay test checkout)
const simulateTestCheckout = async (req, res, next) => {
  try {
    if (hasLiveTestKeys() || env.nodeEnv === 'production') {
      return next(
        new AppError('Simulated checkout is disabled when live Razorpay keys or production mode is active.', 403)
      );
    }
    const { razorpay_order_id, outcome = 'success' } = req.body;
    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (!payment) {
      return next(new AppError('Payment order not found.', 404));
    }
    if (
      req.user.role === 'customer' &&
      String(payment.user) !== String(req.user._id)
    ) {
      return next(new AppError('Access denied.', 403));
    }

    if (outcome === 'fail') {
      payment.status = 'Failed';
      payment.failureReason = 'Customer cancelled or payment declined in test checkout';
      await payment.save();
      return sendSuccess(res, { payment }, 'Payment marked as failed');
    }

    const razorpay_payment_id = `pay_test_${crypto.randomBytes(8).toString('hex')}`;
    const razorpay_signature = computeSignature(razorpay_order_id, razorpay_payment_id);

    return sendSuccess(
      res,
      { razorpay_order_id, razorpay_payment_id, razorpay_signature },
      'Test checkout credentials generated'
    );
  } catch (err) {
    next(err);
  }
};

const markPaymentFailed = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return next(new AppError('Payment not found.', 404));
    if (req.user.role === 'customer' && String(payment.user) !== String(req.user._id)) {
      return next(new AppError('Access denied.', 403));
    }
    if (payment.status === 'Created') {
      payment.status = 'Failed';
      payment.failureReason = req.body?.reason || 'Checkout abandoned or declined';
      await payment.save();
    }
    return sendSuccess(res, payment, 'Payment failure recorded');
  } catch (err) {
    next(err);
  }
};

const getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate('invoice', 'invoiceNumber totalAmount invoiceType')
      .sort({ createdAt: -1 });
    return sendSuccess(res, payments, 'Your payments retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const getAllPayments = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;

    const payments = await Payment.find(filter)
      .populate('user', 'name email phone')
      .populate('invoice', 'invoiceNumber totalAmount invoiceType')
      .sort({ createdAt: -1 });
    return sendSuccess(res, payments, 'Payments retrieved successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  simulateTestCheckout,
  markPaymentFailed,
  getMyPayments,
  getAllPayments,
};
