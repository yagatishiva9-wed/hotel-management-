const { Room, RoomBooking } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { parseBookingDates } = require('../services/bookingService');

const getRooms = async (req, res, next) => {
  try {
    const { category, status, minPrice, maxPrice, minCapacity, search } = req.query;
    const filter = {};

    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.status = status;
    if (minCapacity) filter.capacity = { $gte: Number(minCapacity) };
    if (minPrice || maxPrice) {
      filter.nightlyPrice = {};
      if (minPrice) filter.nightlyPrice.$gte = Number(minPrice);
      if (maxPrice) filter.nightlyPrice.$lte = Number(maxPrice);
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { roomNumber: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const rooms = await Room.find(filter).sort({ roomNumber: 1 });
    return sendSuccess(res, rooms, 'Rooms retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const checkAvailability = async (req, res, next) => {
  try {
    const { checkIn: checkInStr, checkOut: checkOutStr, category, guests } = req.query;
    if (!checkInStr || !checkOutStr) {
      return next(new AppError('Both checkIn and checkOut query parameters are required.', 400));
    }

    const { checkIn, checkOut, nights } = parseBookingDates(checkInStr, checkOutStr);

    const conflictingBookings = await RoomBooking.find({
      status: { $in: ['Confirmed', 'Checked-in'] },
      checkIn: { $lt: checkOut },
      checkOut: { $gt: checkIn },
    }).select('room');

    const unavailableRoomIds = conflictingBookings.map((b) => b.room);

    const roomFilter = {
      _id: { $nin: unavailableRoomIds },
      status: { $ne: 'maintenance' },
    };
    if (category && category !== 'All') {
      roomFilter.category = category;
    }
    if (guests) {
      roomFilter.capacity = { $gte: Number(guests) };
    }

    const availableRooms = await Room.find(roomFilter).sort({ nightlyPrice: 1 });
    return sendSuccess(
      res,
      {
        checkIn,
        checkOut,
        nights,
        count: availableRooms.length,
        rooms: availableRooms,
      },
      'Room availability checked successfully'
    );
  } catch (err) {
    next(err);
  }
};

const getRoomById = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return next(new AppError('Room not found.', 404));
    }
    return sendSuccess(res, room, 'Room retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const createRoom = async (req, res, next) => {
  try {
    const {
      roomNumber,
      title,
      category,
      description,
      nightlyPrice,
      capacity,
      floor,
      amenities,
      images,
      status,
    } = req.body;

    const room = await Room.create({
      roomNumber,
      title,
      category,
      description,
      nightlyPrice,
      capacity,
      floor: floor ?? 1,
      amenities: Array.isArray(amenities) ? amenities : [],
      images: Array.isArray(images) ? images : [],
      status: status || 'available',
    });

    return sendSuccess(res, room, 'Room created successfully', 201);
  } catch (err) {
    next(err);
  }
};

const updateRoom = async (req, res, next) => {
  try {
    const allowedFields = [
      'roomNumber',
      'title',
      'category',
      'description',
      'nightlyPrice',
      'capacity',
      'floor',
      'amenities',
      'images',
      'status',
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const room = await Room.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!room) {
      return next(new AppError('Room not found.', 404));
    }

    return sendSuccess(res, room, 'Room updated successfully');
  } catch (err) {
    next(err);
  }
};

const deleteRoom = async (req, res, next) => {
  try {
    const activeBooking = await RoomBooking.findOne({
      room: req.params.id,
      status: { $in: ['Pending', 'Confirmed', 'Checked-in'] },
    });
    if (activeBooking) {
      return next(
        new AppError('Cannot delete room with active or upcoming bookings.', 400)
      );
    }

    const room = await Room.findByIdAndDelete(req.params.id);
    if (!room) {
      return next(new AppError('Room not found.', 404));
    }

    return sendSuccess(res, null, 'Room deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getRooms,
  checkAvailability,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
};
