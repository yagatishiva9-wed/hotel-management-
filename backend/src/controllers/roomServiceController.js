const { Room, RoomServiceRequest, RoomBooking } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { nextSequenceNumber } = require('../utils/sequences');

const ROOM_BOARD_STATUSES = ['available', 'occupied', 'cleaning', 'reserved'];
const ROOM_BOARD_STATUS_MAP = {
  available: 'free',
  occupied: 'in_service',
  maintenance: 'in_service',
  cleaning: 'cleaning',
  reserved: 'reserved',
};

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

    // A room with an active room service request is "In Service".
    await Room.updateOne(
      { _id: booking.room, status: { $nin: ['occupied', 'maintenance'] } },
      { $set: { status: 'occupied' } }
    );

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

const buildRoomBoard = async () => {
  const now = new Date();
  const [rooms, bookings, openServices] = await Promise.all([
    Room.find()
      .sort({ roomNumber: 1 })
      .select('roomNumber title category floor capacity status'),
    RoomBooking.find({
      status: { $in: ['Checked-in', 'Confirmed'] },
      checkOut: { $gt: now },
    })
      .populate('user', 'name email phone')
      .sort({ checkIn: 1 }),
    RoomServiceRequest.find({ status: { $in: ['Pending', 'In Progress'] } }).select('room'),
  ]);

  const inHouseByRoom = new Map();
  const upcomingByRoom = new Map();
  bookings.forEach((b) => {
    const key = String(b.room);
    if (b.status === 'Checked-in' && !inHouseByRoom.has(key)) {
      inHouseByRoom.set(key, b);
    } else if (b.status === 'Confirmed' && b.checkIn <= now && !inHouseByRoom.has(key)) {
      inHouseByRoom.set(key, b);
    } else if (b.status === 'Confirmed' && !upcomingByRoom.has(key)) {
      upcomingByRoom.set(key, b);
    }
  });

  const serviceCountByRoom = new Map();
  openServices.forEach((s) => {
    const key = String(s.room);
    serviceCountByRoom.set(key, (serviceCountByRoom.get(key) || 0) + 1);
  });

  const summary = { total: 0, free: 0, inService: 0, cleaning: 0, reserved: 0 };
  const boardRooms = rooms.map((room) => {
    const key = String(room._id);
    const stay = inHouseByRoom.get(key) || null;
    const upcoming = stay ? null : upcomingByRoom.get(key) || null;
    const booking = stay || upcoming;
    const boardStatus = ROOM_BOARD_STATUS_MAP[room.status] || 'free';

    summary.total += 1;
    if (boardStatus === 'free') summary.free += 1;
    else if (boardStatus === 'in_service') summary.inService += 1;
    else if (boardStatus === 'cleaning') summary.cleaning += 1;
    else if (boardStatus === 'reserved') summary.reserved += 1;

    return {
      _id: room._id,
      roomNumber: room.roomNumber,
      title: room.title,
      category: room.category,
      floor: room.floor,
      capacity: room.capacity,
      status: room.status,
      boardStatus,
      guestName: booking?.user?.name || null,
      guestPhone: booking?.user?.phone || null,
      stay: booking
        ? {
            _id: booking._id,
            status: booking.status,
            bookingNumber: booking.bookingNumber,
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            guests: booking.guests,
          }
        : null,
      openServiceRequests: serviceCountByRoom.get(key) || 0,
    };
  });

  return { summary, rooms: boardRooms };
};

const getRoomBoard = async (_req, res, next) => {
  try {
    const board = await buildRoomBoard();
    return sendSuccess(res, board, 'Room status board retrieved');
  } catch (err) {
    next(err);
  }
};

const updateRoomStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!ROOM_BOARD_STATUSES.includes(status)) {
      return next(new AppError('Invalid room status.', 400));
    }
    const room = await Room.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true, runValidators: true }
    );
    if (!room) {
      return next(new AppError('Room not found.', 404));
    }
    return sendSuccess(
      res,
      {
        _id: room._id,
        roomNumber: room.roomNumber,
        status: room.status,
        boardStatus: ROOM_BOARD_STATUS_MAP[room.status] || 'free',
      },
      `Room ${room.roomNumber} status updated`
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createRoomService,
  getMyRoomServices,
  getAllRoomServices,
  updateRoomService,
  getRoomBoard,
  updateRoomStatus,
};
