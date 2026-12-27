const {
  Invoice,
  RoomBooking,
  RestaurantOrder,
  RoomServiceRequest,
} = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { nextSequenceNumber } = require('../utils/sequences');
const { calculatePricing } = require('../utils/pricing');

const buildInvoiceForTarget = async ({
  invoiceType,
  referenceId,
  couponCode = '',
  manualDiscount = 0,
  notes = '',
  actorUser,
}) => {
  let targetUserId;
  let roomBookingId = null;
  const restaurantOrderIds = [];
  const roomServiceIds = [];
  const lineItems = [];
  let subtotal = 0;

  if (invoiceType === 'room_booking') {
    const booking = await RoomBooking.findById(referenceId).populate('room', 'roomNumber title');
    if (!booking) throw new AppError('Room booking not found.', 404);
    if (actorUser.role === 'customer' && String(booking.user) !== String(actorUser._id)) {
      throw new AppError('Access denied.', 403);
    }
    targetUserId = booking.user;
    roomBookingId = booking._id;
    lineItems.push({
      description: `${booking.room.title} (Room ${booking.room.roomNumber}) × ${booking.nights} night(s)`,
      category: 'Accommodation',
      quantity: booking.nights,
      unitPrice: booking.pricePerNight,
      total: booking.subtotal,
    });
    subtotal = booking.subtotal;
    couponCode = couponCode || booking.couponCode;
  } else if (invoiceType === 'restaurant_order') {
    const order = await RestaurantOrder.findById(referenceId);
    if (!order) throw new AppError('Restaurant order not found.', 404);
    if (actorUser.role === 'customer' && String(order.user) !== String(actorUser._id)) {
      throw new AppError('Access denied.', 403);
    }
    targetUserId = order.user;
    restaurantOrderIds.push(order._id);
    for (const item of order.items) {
      lineItems.push({
        description: item.name,
        category: 'Restaurant',
        quantity: item.quantity,
        unitPrice: item.price,
        total: item.price * item.quantity,
      });
    }
    subtotal = order.subtotal;
    couponCode = couponCode || order.couponCode;
  } else if (invoiceType === 'room_service') {
    const rs = await RoomServiceRequest.findById(referenceId).populate('room', 'roomNumber title');
    if (!rs) throw new AppError('Room service request not found.', 404);
    if (actorUser.role === 'customer' && String(rs.user) !== String(actorUser._id)) {
      throw new AppError('Access denied.', 403);
    }
    targetUserId = rs.user;
    roomBookingId = rs.roomBooking;
    roomServiceIds.push(rs._id);
    lineItems.push({
      description: `Room ${rs.room?.roomNumber || ''} - ${rs.serviceType}: ${rs.description}`,
      category: 'Room Service',
      quantity: 1,
      unitPrice: rs.chargeAmount,
      total: rs.chargeAmount,
    });
    subtotal = rs.chargeAmount;
  } else if (invoiceType === 'combined') {
    const booking = await RoomBooking.findById(referenceId).populate('room', 'roomNumber title');
    if (!booking) throw new AppError('Room booking not found for combined bill.', 404);
    if (actorUser.role === 'customer' && String(booking.user) !== String(actorUser._id)) {
      throw new AppError('Access denied.', 403);
    }
    targetUserId = booking.user;
    roomBookingId = booking._id;

    if (booking.paymentStatus !== 'Paid') {
      lineItems.push({
        description: `${booking.room.title} (Room ${booking.room.roomNumber}) × ${booking.nights} night(s)`,
        category: 'Accommodation',
        quantity: booking.nights,
        unitPrice: booking.pricePerNight,
        total: booking.subtotal,
      });
      subtotal += booking.subtotal;
    }

    const roomOrders = await RestaurantOrder.find({
      roomBooking: booking._id,
      status: { $ne: 'Cancelled' },
      paymentStatus: 'Unpaid',
    });
    for (const ord of roomOrders) {
      restaurantOrderIds.push(ord._id);
      for (const item of ord.items) {
        lineItems.push({
          description: `${item.name} (${ord.orderNumber})`,
          category: 'In-Room Dining',
          quantity: item.quantity,
          unitPrice: item.price,
          total: item.price * item.quantity,
        });
      }
      subtotal += ord.subtotal;
    }

    const roomServices = await RoomServiceRequest.find({
      roomBooking: booking._id,
      status: { $ne: 'Cancelled' },
      paymentStatus: 'Unpaid',
      chargeAmount: { $gt: 0 },
    });
    for (const rs of roomServices) {
      roomServiceIds.push(rs._id);
      lineItems.push({
        description: `Room Service (${rs.serviceType}): ${rs.description}`,
        category: 'Room Service',
        quantity: 1,
        unitPrice: rs.chargeAmount,
        total: rs.chargeAmount,
      });
      subtotal += rs.chargeAmount;
    }

    if (lineItems.length === 0) {
      throw new AppError('No unpaid charges remain for this stay.', 400);
    }
  } else {
    throw new AppError('Invalid invoice type.', 400);
  }

  const pricing = await calculatePricing({ subtotal, couponCode, manualDiscount });
  const invoiceNumber = await nextSequenceNumber('invoiceSequence', 'INV');

  const invoice = await Invoice.create({
    invoiceNumber,
    user: targetUserId,
    invoiceType,
    roomBooking: roomBookingId,
    restaurantOrders: restaurantOrderIds,
    roomServiceRequests: roomServiceIds,
    lineItems,
    subtotal: pricing.subtotal,
    discountAmount: pricing.discountAmount,
    couponCode: pricing.couponCode,
    taxRate: pricing.taxRate,
    cgstRate: pricing.cgstRate,
    sgstRate: pricing.sgstRate,
    taxAmount: pricing.taxAmount,
    cgstAmount: pricing.cgstAmount,
    sgstAmount: pricing.sgstAmount,
    totalAmount: pricing.totalAmount,
    paymentStatus: pricing.totalAmount === 0 ? 'Paid' : 'Unpaid',
    notes,
  });

  return Invoice.findById(invoice._id)
    .populate('user', 'name email phone address')
    .populate({
      path: 'roomBooking',
      select: 'bookingNumber checkIn checkOut nights room',
      populate: { path: 'room', select: 'roomNumber title category' },
    })
    .populate('payment', 'razorpayOrderId razorpayPaymentId status paidAt');
};

const generateInvoice = async (req, res, next) => {
  try {
    const { invoiceType, referenceId, couponCode, manualDiscount, notes } = req.body;
    const invoice = await buildInvoiceForTarget({
      invoiceType,
      referenceId,
      couponCode,
      manualDiscount: ['admin', 'receptionist'].includes(req.user.role) ? manualDiscount : 0,
      notes,
      actorUser: req.user,
    });
    return sendSuccess(res, invoice, 'Invoice generated successfully', 201);
  } catch (err) {
    next(err);
  }
};

const getMyInvoices = async (req, res, next) => {
  try {
    const invoices = await Invoice.find({ user: req.user._id })
      .populate('roomBooking', 'bookingNumber checkIn checkOut')
      .populate('payment', 'razorpayOrderId razorpayPaymentId status paidAt')
      .sort({ createdAt: -1 });
    return sendSuccess(res, invoices, 'Your invoices retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const getAllInvoices = async (req, res, next) => {
  try {
    const { paymentStatus, invoiceType } = req.query;
    const filter = {};
    if (paymentStatus && paymentStatus !== 'All') filter.paymentStatus = paymentStatus;
    if (invoiceType && invoiceType !== 'All') filter.invoiceType = invoiceType;

    const invoices = await Invoice.find(filter)
      .populate('user', 'name email phone')
      .populate('roomBooking', 'bookingNumber')
      .populate('payment', 'razorpayOrderId razorpayPaymentId status paidAt')
      .sort({ createdAt: -1 });
    return sendSuccess(res, invoices, 'Invoices retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('user', 'name email phone address')
      .populate({
        path: 'roomBooking',
        select: 'bookingNumber checkIn checkOut nights guests room',
        populate: { path: 'room', select: 'roomNumber title category' },
      })
      .populate('restaurantOrders', 'orderNumber orderType totalAmount')
      .populate('roomServiceRequests', 'requestNumber serviceType chargeAmount')
      .populate('payment', 'razorpayOrderId razorpayPaymentId status paidAt');

    if (!invoice) {
      return next(new AppError('Invoice not found.', 404));
    }
    if (
      req.user.role === 'customer' &&
      String(invoice.user._id) !== String(req.user._id)
    ) {
      return next(new AppError('Access denied.', 403));
    }

    return sendSuccess(res, invoice, 'Invoice retrieved successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  buildInvoiceForTarget,
  generateInvoice,
  getMyInvoices,
  getAllInvoices,
  getInvoiceById,
};
