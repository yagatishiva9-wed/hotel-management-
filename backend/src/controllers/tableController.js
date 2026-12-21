const { RestaurantTable, TableBooking } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { nextSequenceNumber } = require('../utils/sequences');

const normalizeDateDay = (dateInput) => {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    throw new AppError('Invalid reservation date.', 400);
  }
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const getTables = async (req, res, next) => {
  try {
    const { date, timeSlot, partySize } = req.query;
    const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
    if (partySize) filter.capacity = { $gte: Number(partySize) };

    const tables = await RestaurantTable.find(filter).sort({ tableNumber: 1 }).lean();

    if (date && timeSlot) {
      const normalizedDate = normalizeDateDay(date);
      const booked = await TableBooking.find({
        reservationDate: normalizedDate,
        timeSlot,
        status: { $in: ['Pending', 'Confirmed', 'Seated'] },
      }).select('table');
      const bookedIds = new Set(booked.map((b) => String(b.table)));

      const enriched = tables.map((t) => ({
        ...t,
        isAvailableForSlot: t.status !== 'maintenance' && !bookedIds.has(String(t._id)),
      }));
      return sendSuccess(res, enriched, 'Tables retrieved with slot availability');
    }

    return sendSuccess(res, tables, 'Tables retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const createTable = async (req, res, next) => {
  try {
    const { tableNumber, capacity, location, status } = req.body;
    const table = await RestaurantTable.create({
      tableNumber: tableNumber.trim(),
      capacity: Number(capacity),
      location: location || 'Main Dining',
      status: status || 'available',
    });
    return sendSuccess(res, table, 'Table created successfully', 201);
  } catch (err) {
    next(err);
  }
};

const updateTable = async (req, res, next) => {
  try {
    const allowed = ['tableNumber', 'capacity', 'location', 'status', 'isActive'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    const table = await RestaurantTable.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!table) {
      return next(new AppError('Table not found.', 404));
    }
    return sendSuccess(res, table, 'Table updated successfully');
  } catch (err) {
    next(err);
  }
};

const deleteTable = async (req, res, next) => {
  try {
    const activeReservation = await TableBooking.findOne({
      table: req.params.id,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    });
    if (activeReservation) {
      return next(new AppError('Cannot delete table with active reservations.', 400));
    }
    const table = await RestaurantTable.findByIdAndDelete(req.params.id);
    if (!table) {
      return next(new AppError('Table not found.', 404));
    }
    return sendSuccess(res, null, 'Table deleted successfully');
  } catch (err) {
    next(err);
  }
};

const bookTable = async (req, res, next) => {
  try {
    const {
      tableId,
      reservationDate: dateStr,
      timeSlot,
      partySize,
      guestName,
      guestPhone,
      specialRequests = '',
    } = req.body;

    const reservationDate = normalizeDateDay(dateStr);
    const size = Number(partySize);

    const existingBookings = await TableBooking.find({
      reservationDate,
      timeSlot,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    }).select('table');
    const bookedTableIds = new Set(existingBookings.map((b) => String(b.table)));

    let selectedTable;
    if (tableId) {
      selectedTable = await RestaurantTable.findById(tableId);
      if (!selectedTable || !selectedTable.isActive || selectedTable.status === 'maintenance') {
        return next(new AppError('Selected table is unavailable.', 400));
      }
      if (selectedTable.capacity < size) {
        return next(
          new AppError(`Table ${selectedTable.tableNumber} seats up to ${selectedTable.capacity} guests.`, 400)
        );
      }
      if (bookedTableIds.has(String(selectedTable._id))) {
        return next(new AppError('Selected table is already reserved for that time slot.', 409));
      }
    } else {
      const candidates = await RestaurantTable.find({
        isActive: true,
        status: { $ne: 'maintenance' },
        capacity: { $gte: size },
      }).sort({ capacity: 1 });

      selectedTable = candidates.find((t) => !bookedTableIds.has(String(t._id)));
      if (!selectedTable) {
        return next(
          new AppError('No tables available matching your party size for the selected slot.', 409)
        );
      }
    }

    const reservationNumber = await nextSequenceNumber('reservationSequence', 'TBL');
    const booking = await TableBooking.create({
      reservationNumber,
      user: req.user._id,
      table: selectedTable._id,
      reservationDate,
      timeSlot,
      partySize: size,
      guestName: (guestName || req.user.name).trim(),
      guestPhone: (guestPhone || req.user.phone || '').trim(),
      specialRequests,
      status: 'Confirmed',
    });

    const populated = await TableBooking.findById(booking._id)
      .populate('table', 'tableNumber capacity location')
      .populate('user', 'name email phone');

    return sendSuccess(res, populated, 'Table reserved successfully', 201);
  } catch (err) {
    next(err);
  }
};

const getMyTableBookings = async (req, res, next) => {
  try {
    const bookings = await TableBooking.find({ user: req.user._id })
      .populate('table', 'tableNumber capacity location')
      .sort({ reservationDate: -1, createdAt: -1 });
    return sendSuccess(res, bookings, 'Your table reservations retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const getAllTableBookings = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;

    const bookings = await TableBooking.find(filter)
      .populate('table', 'tableNumber capacity location')
      .populate('user', 'name email phone')
      .sort({ reservationDate: -1, createdAt: -1 });
    return sendSuccess(res, bookings, 'Table reservations retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const updateTableBookingStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const booking = await TableBooking.findById(req.params.id);
    if (!booking) {
      return next(new AppError('Table reservation not found.', 404));
    }

    if (req.user.role === 'customer') {
      if (String(booking.user) !== String(req.user._id)) {
        return next(new AppError('Access denied.', 403));
      }
      if (status !== 'Cancelled') {
        return next(new AppError('Customers can only cancel table reservations.', 403));
      }
    }

    booking.status = status;
    await booking.save();

    if (status === 'Seated') {
      await RestaurantTable.updateOne({ _id: booking.table }, { $set: { status: 'occupied' } });
    } else if (['Completed', 'Cancelled'].includes(status)) {
      await RestaurantTable.updateOne({ _id: booking.table }, { $set: { status: 'available' } });
    }

    const populated = await TableBooking.findById(booking._id)
      .populate('table', 'tableNumber capacity location status')
      .populate('user', 'name email phone');

    return sendSuccess(res, populated, `Reservation updated to ${status}`);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getTables,
  createTable,
  updateTable,
  deleteTable,
  bookTable,
  getMyTableBookings,
  getAllTableBookings,
  updateTableBookingStatus,
};
