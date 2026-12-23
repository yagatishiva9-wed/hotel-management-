const {
  RestaurantOrder,
  FoodItem,
  Cart,
  RoomBooking,
  RestaurantTable,
} = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { nextSequenceNumber } = require('../utils/sequences');
const { calculatePricing } = require('../utils/pricing');
const { applyLocationPrice, resolveLocation } = require('../utils/locations');

const ORDER_TRANSITIONS = {
  Pending: ['Confirmed', 'Preparing', 'Cancelled'],
  Confirmed: ['Preparing', 'Cancelled'],
  Preparing: ['Ready'],
  Ready: ['Served'],
  Served: [],
  Cancelled: [],
};

const createOrder = async (req, res, next) => {
  try {
    const {
      items: bodyItems,
      fromCart,
      orderType = 'dine_in',
      tableId,
      roomBookingId,
      location = 'mumbai',
      specialInstructions = '',
      couponCode = '',
    } = req.body;

    const resolvedLoc = resolveLocation(location);

    let rawItems = Array.isArray(bodyItems) ? bodyItems : [];
    if (fromCart) {
      const cart = await Cart.findOne({ user: req.user._id });
      if (!cart || cart.items.length === 0) {
        return next(new AppError('Your cart is empty.', 400));
      }
      rawItems = cart.items.map((c) => ({
        foodItemId: c.foodItem,
        quantity: c.quantity,
        notes: c.notes,
      }));
    }

    if (rawItems.length === 0) {
      return next(new AppError('Order must contain at least one food item.', 400));
    }

    if (orderType === 'room_service') {
      if (!roomBookingId) {
        return next(new AppError('Active room booking is required for room service orders.', 400));
      }
      const booking = await RoomBooking.findById(roomBookingId);
      if (!booking || booking.status !== 'Checked-in') {
        return next(new AppError('Room service orders require a Checked-in room booking.', 400));
      }
      if (req.user.role === 'customer' && String(booking.user) !== String(req.user._id)) {
        return next(new AppError('You can only order room service for your own stay.', 403));
      }
    }

    if (tableId) {
      const table = await RestaurantTable.findById(tableId);
      if (!table || !table.isActive) {
        return next(new AppError('Selected table not found or inactive.', 404));
      }
    }

    const foodIds = rawItems.map((i) => i.foodItemId || i.foodItem);
    const foods = await FoodItem.find({ _id: { $in: foodIds } });
    const foodMap = new Map(foods.map((f) => [String(f._id), f]));

    const orderItems = [];
    let subtotal = 0;

    for (const item of rawItems) {
      const id = String(item.foodItemId || item.foodItem);
      const food = foodMap.get(id);
      if (!food) {
        return next(new AppError(`Food item ${id} not found.`, 404));
      }
      if (!food.isAvailable) {
        return next(new AppError(`${food.name} is currently out of stock.`, 400));
      }
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = applyLocationPrice(food.price, resolvedLoc.code);
      subtotal += unitPrice * qty;
      orderItems.push({
        foodItem: food._id,
        name: food.name,
        price: unitPrice,
        quantity: qty,
        notes: item.notes || '',
      });
    }

    const pricing = await calculatePricing({ subtotal, couponCode });
    const orderNumber = await nextSequenceNumber('orderSequence', 'ORD');

    const order = await RestaurantOrder.create({
      orderNumber,
      user: req.user._id,
      orderType,
      table: tableId || null,
      roomBooking: roomBookingId || null,
      items: orderItems,
      subtotal: pricing.subtotal,
      location: resolvedLoc.code,
      taxRate: pricing.taxRate,
      taxAmount: pricing.taxAmount,
      discountAmount: pricing.discountAmount,
      couponCode: pricing.couponCode,
      totalAmount: pricing.totalAmount,
      status: 'Pending',
      specialInstructions,
    });

    if (fromCart) {
      await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    }

    const populated = await RestaurantOrder.findById(order._id)
      .populate('user', 'name email phone')
      .populate('table', 'tableNumber location')
      .populate('roomBooking', 'bookingNumber');

    return sendSuccess(res, populated, 'Order placed successfully', 201);
  } catch (err) {
    next(err);
  }
};

const getAllOrders = async (req, res, next) => {
  try {
    const { status, orderType } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (orderType && orderType !== 'All') filter.orderType = orderType;

    const orders = await RestaurantOrder.find(filter)
      .populate('user', 'name email phone')
      .populate('table', 'tableNumber location')
      .populate({
        path: 'roomBooking',
        select: 'bookingNumber room',
        populate: { path: 'room', select: 'roomNumber title' },
      })
      .sort({ createdAt: -1 });

    return sendSuccess(res, orders, 'Orders retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const getMyOrders = async (req, res, next) => {
  try {
    const orders = await RestaurantOrder.find({ user: req.user._id })
      .populate('table', 'tableNumber location')
      .populate('roomBooking', 'bookingNumber')
      .sort({ createdAt: -1 });

    return sendSuccess(res, orders, 'Your orders retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await RestaurantOrder.findById(req.params.id);
    if (!order) {
      return next(new AppError('Order not found.', 404));
    }

    if (req.user.role === 'customer') {
      if (String(order.user) !== String(req.user._id)) {
        return next(new AppError('Access denied.', 403));
      }
      if (status !== 'Cancelled' || !['Pending', 'Confirmed'].includes(order.status)) {
        return next(
          new AppError('Customers can only cancel orders that are Pending or Confirmed.', 403)
        );
      }
    }

    if (req.user.role === 'kitchen_staff') {
      if (!['Preparing', 'Ready'].includes(status)) {
        return next(
          new AppError('Kitchen staff can only update orders to Preparing or Ready.', 403)
        );
      }
    }

    if (!ORDER_TRANSITIONS[order.status]?.includes(status)) {
      return next(
        new AppError(`Cannot transition order status from ${order.status} to ${status}.`, 400)
      );
    }

    order.status = status;
    await order.save();

    const populated = await RestaurantOrder.findById(order._id)
      .populate('user', 'name email phone')
      .populate('table', 'tableNumber location')
      .populate('roomBooking', 'bookingNumber');

    return sendSuccess(res, populated, `Order status updated to ${status}`);
  } catch (err) {
    next(err);
  }
};

module.exports = { createOrder, getAllOrders, getMyOrders, updateOrderStatus };
