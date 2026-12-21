const { RoomServiceRequest, RoomBooking } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { nextSequenceNumber } = require('../utils/sequences');

const DEFAULT_SERVICE_CHARGES = {
  housekeeping: 0,
  extra_towels: 0,
  laundry: 350,
  maintenance: 0,
  food_delivery: 150,
  other: 0,
};

const createRoomService = async (req, res, next) => {
  try {
    const { roomBookingId, serviceType, description, chargeAmount } = req.body;

    const booking = await RoomBooking.findById(roomBookingId);
    if (!booking) {
      return next(new AppError('Room booking not found.', 404));
    }
    if (booking.status !== 'Checked-in') {
      return next(
        new AppError('Room service requests are only available for Checked-in bookings.', 400)
      );
    }

    if (req.user.role === 'customer' && String(booking.user) !== String(req.user._id)) {
      return next(new AppError('You can only request room service for your own stay.', 403));
    }

    const requestNumber = await nextSequenceNumber('serviceSequence', 'RS');
    const resolvedCharge =
      ['admin', 'receptionist'].includes(req.user.role) && chargeAmount !== undefined
        ? Number(chargeAmount)
        : DEFAULT_SERVICE_CHARGES[serviceType] || 0;

    const serviceReq = await RoomServiceRequest.create({
      requestNumber,
      user: booking.user,
      roomBooking: booking._id,
      room: booking.room,
      serviceType,
      description: description.trim(),
      chargeAmount: resolvedCharge,
      paymentStatus: resolvedCharge === 0 ? 'Paid' : 'Unpaid',
      status: 'Pending',
    });

    const populated = await RoomServiceRequest.findById(serviceReq._id)
      .populate('room', 'roomNumber title')
      .populate('roomBooking', 'bookingNumber')
      .populate('user', 'name email phone');

    return sendSuccess(res, populated, 'Room service request submitted', 201);
  } catch (err) {
    next(err);
  }
};

const getMyRoomServices = async (req, res, next) => {
  try {
    const requests = await RoomServiceRequest.find({ user: req.user._id })
      .populate('room', 'roomNumber title')
      .populate('roomBooking', 'bookingNumber')
      .sort({ createdAt: -1 });
    return sendSuccess(res, requests, 'Your room service requests retrieved');
  } catch (err) {
    next(err);
  }
};

const getAllRoomServices = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;

    const requests = await RoomServiceRequest.find(filter)
      .populate('room', 'roomNumber title')
      .populate('roomBooking', 'bookingNumber status')
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    return sendSuccess(res, requests, 'Room service requests retrieved');
  } catch (err) {
    next(err);
  }
};

const updateRoomService = async (req, res, next) => {
  try {
    const { status, chargeAmount } = req.body;
    const reqDoc = await RoomServiceRequest.findById(req.params.id);
    if (!reqDoc) {
      return next(new AppError('Room service request not found.', 404));
    }

    if (status) {
      reqDoc.status = status;
      if (status === 'Completed') {
        reqDoc.completedAt = new Date();
      }
    }
    if (chargeAmount !== undefined) {
      reqDoc.chargeAmount = Math.max(0, Number(chargeAmount));
      reqDoc.paymentStatus = reqDoc.chargeAmount === 0 ? 'Paid' : 'Unpaid';
    }
    reqDoc.assignedTo = req.user._id;
    await reqDoc.save();

    const populated = await RoomServiceRequest.findById(reqDoc._id)
      .populate('room', 'roomNumber title')
      .populate('roomBooking', 'bookingNumber')
      .populate('user', 'name email phone');

    return sendSuccess(res, populated, 'Room service request updated');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createRoomService,
  getMyRoomServices,
  getAllRoomServices,
  updateRoomService,
};
