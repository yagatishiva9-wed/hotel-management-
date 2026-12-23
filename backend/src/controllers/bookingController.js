const { RoomBooking } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const {
  createRoomBookingAtomic,
  transitionBookingStatusAtomic,
} = require('../services/bookingService');

const createBooking = async (req, res, next) => {
  try {
    const {
      roomId,
      checkIn,
      checkOut,
      guests,
      location,
      specialRequests,
      couponCode,
      userId,
      confirmImmediately,
    } = req.body;

    // Staff/Receptionist may create bookings on behalf of a customer; Admin cannot book rooms
    if (req.user.role === 'admin') {
      return next(new AppError('Admin accounts cannot book hotel rooms.', 403));
    }
    if (!location || !String(location).trim()) {
      return next(new AppError('Please select a location before booking a room.', 400));
    }
    const targetUserId =
      req.user.role === 'receptionist' && userId ? userId : req.user._id;

    const initialStatus =
      confirmImmediately === false ? 'Pending' : 'Confirmed';

    const booking = await createRoomBookingAtomic({
      userId: targetUserId,
      roomId,
      checkInInput: checkIn,
      checkOutInput: checkOut,
      guests,
      location,
      specialRequests,
      couponCode,
      initialStatus,
    });

    const populated = await RoomBooking.findById(booking._id)
      .populate('room', 'roomNumber title category nightlyPrice images capacity')
      .populate('user', 'name email phone');

    return sendSuccess(res, populated, 'Room booking created successfully', 201);
  } catch (err) {
    next(err);
  }
};

const getAllBookings = async (req, res, next) => {
  try {
    const { status, paymentStatus, roomId } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (paymentStatus && paymentStatus !== 'All') filter.paymentStatus = paymentStatus;
    if (roomId) filter.room = roomId;

    const bookings = await RoomBooking.find(filter)
      .populate('room', 'roomNumber title category nightlyPrice images')
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    return sendSuccess(res, bookings, 'Bookings retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await RoomBooking.find({ user: req.user._id })
      .populate('room', 'roomNumber title category nightlyPrice images amenities capacity')
      .sort({ createdAt: -1 });

    return sendSuccess(res, bookings, 'Your bookings retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const getBookingById = async (req, res, next) => {
  try {
    const booking = await RoomBooking.findById(req.params.id)
      .populate('room', 'roomNumber title category nightlyPrice images amenities capacity')
      .populate('user', 'name email phone');

    if (!booking) {
      return next(new AppError('Booking not found.', 404));
    }

    if (
      req.user.role === 'customer' &&
      String(booking.user._id) !== String(req.user._id)
    ) {
      return next(new AppError('Access denied.', 403));
    }

    return sendSuccess(res, booking, 'Booking retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const updateBookingStatus = async (req, res, next) => {
  try {
    const { status, cancelReason } = req.body;
    const updated = await transitionBookingStatusAtomic({
      bookingId: req.params.id,
      targetStatus: status,
      actorUser: req.user,
      cancelReason,
    });

    const populated = await RoomBooking.findById(updated._id)
      .populate('room', 'roomNumber title category nightlyPrice images status')
      .populate('user', 'name email phone');

    return sendSuccess(res, populated, `Booking status updated to ${status}`);
  } catch (err) {
    next(err);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const updated = await transitionBookingStatusAtomic({
      bookingId: req.params.id,
      targetStatus: 'Cancelled',
      actorUser: req.user,
      cancelReason: req.body?.cancelReason || 'Cancelled by guest',
    });

    const populated = await RoomBooking.findById(updated._id)
      .populate('room', 'roomNumber title category nightlyPrice images')
      .populate('user', 'name email phone');

    return sendSuccess(res, populated, 'Booking cancelled successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createBooking,
  getAllBookings,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
};
