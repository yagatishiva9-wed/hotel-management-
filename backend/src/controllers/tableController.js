const { Restaurant, RestaurantTable, TableBooking } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { nextSequenceNumber } = require('../utils/sequences');

const normalizeDateDay = (dateInput) => {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    throw new AppError('Invalid reservation date.', 400);
  }
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const isDateBeforeToday = (dateInput, parsedDate) => {
  const now = new Date();
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [y, m, day] = dateInput.trim().split('-').map(Number);
    const inputMs = Date.UTC(y, m - 1, day);
    const todayMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return inputMs < todayMs;
  }
  const inputMs = Date.UTC(
    parsedDate.getUTCFullYear(),
    parsedDate.getUTCMonth(),
    parsedDate.getUTCDate()
  );
  const todayUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return inputMs < todayUtcMs;
};

const syncTableStatus = async (tableId) => {
  const table = await RestaurantTable.findById(tableId);
  if (!table || table.status === 'maintenance') return table;

  const hasActiveSeated = await TableBooking.exists({
    table: tableId,
    status: 'Seated',
  });

  const nextStatus = hasActiveSeated ? 'occupied' : 'available';
  if (table.status !== nextStatus) {
    table.status = nextStatus;
    await table.save();
  }
  return table;
};

const getTables = async (req, res, next) => {
  try {
    const { date, timeSlot, partySize, restaurantId } = req.query;
    const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
    if (partySize) filter.capacity = { $gte: Number(partySize) };
    if (restaurantId && restaurantId !== 'all') filter.restaurant = restaurantId;

    const tables = await RestaurantTable.find(filter)
      .populate('restaurant', 'name slug cuisine location image openingHours priceRange')
      .sort({ tableNumber: 1 })
      .lean();

    if (date && timeSlot) {
      const normalizedDate = normalizeDateDay(date);
      const bookingFilter = {
        reservationDate: normalizedDate,
        timeSlot,
        status: { $in: ['Pending', 'Confirmed', 'Seated'] },
      };
      if (restaurantId && restaurantId !== 'all') {
        bookingFilter.restaurant = restaurantId;
      }

      const booked = await TableBooking.find(bookingFilter).select('table');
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
    const { tableNumber, capacity, location, status, restaurantId, restaurant } = req.body;
    const targetRestaurantId = restaurantId || restaurant || null;

    if (targetRestaurantId) {
      const exists = await Restaurant.exists({ _id: targetRestaurantId });
      if (!exists) {
        return next(new AppError('Selected restaurant not found.', 404));
      }
    }

    const table = await RestaurantTable.create({
      restaurant: targetRestaurantId,
      tableNumber: tableNumber.trim(),
      capacity: Number(capacity),
      location: location || 'Main Dining',
      status: status || 'available',
    });

    const populated = await RestaurantTable.findById(table._id).populate(
      'restaurant',
      'name slug cuisine location'
    );
    return sendSuccess(res, populated, 'Table created successfully', 201);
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
    if (req.body.restaurantId !== undefined || req.body.restaurant !== undefined) {
      const nextRest = req.body.restaurantId ?? req.body.restaurant;
      updates.restaurant = nextRest || null;
    }

    const table = await RestaurantTable.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('restaurant', 'name slug cuisine location');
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
      location,
      restaurantId,
      tableId,
      reservationDate: dateStr,
      timeSlot,
      partySize,
      guestName,
      guestPhone,
      specialRequests = '',
    } = req.body;

    if (!location || !String(location).trim()) {
      return next(new AppError('Please select a location before reserving a table.', 400));
    }

    const reservationDate = normalizeDateDay(dateStr);
    if (isDateBeforeToday(dateStr, reservationDate)) {
      return next(
        new AppError('Reservation date must be today or a future date.', 400)
      );
    }

    const size = Number(partySize);

    if (restaurantId) {
      const restaurantDoc = await Restaurant.findById(restaurantId);
      if (!restaurantDoc || !restaurantDoc.isActive) {
        return next(new AppError('Selected restaurant is not available.', 404));
      }
    }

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
      if (
        restaurantId &&
        selectedTable.restaurant &&
        String(selectedTable.restaurant) !== String(restaurantId)
      ) {
        return next(new AppError('Selected table does not belong to this restaurant.', 400));
      }
      if (selectedTable.capacity < size) {
        return next(
          new AppError(
            `Table ${selectedTable.tableNumber} seats up to ${selectedTable.capacity} guests.`,
            400
          )
        );
      }
      if (bookedTableIds.has(String(selectedTable._id))) {
        return next(new AppError('Selected table is already reserved for that time slot.', 409));
      }
    } else {
      const candidateFilter = {
        isActive: true,
        status: { $ne: 'maintenance' },
        capacity: { $gte: size },
      };
      if (restaurantId) {
        candidateFilter.restaurant = restaurantId;
      }
      const candidates = await RestaurantTable.find(candidateFilter).sort({ capacity: 1 });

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
      restaurant: selectedTable.restaurant || restaurantId || null,
      location: String(location).trim().toLowerCase(),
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
      .populate('restaurant', 'name slug cuisine location image openingHours')
      .populate('table', 'tableNumber capacity location status')
      .populate('user', 'name email phone');

    return sendSuccess(res, populated, 'Table reserved successfully', 201);
  } catch (err) {
    next(err);
  }
};

const getMyTableBookings = async (req, res, next) => {
  try {
    const bookings = await TableBooking.find({ user: req.user._id })
      .populate('restaurant', 'name slug cuisine location image openingHours')
      .populate('table', 'tableNumber capacity location status')
      .sort({ reservationDate: -1, createdAt: -1 });
    return sendSuccess(res, bookings, 'Your table reservations retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const getAllTableBookings = async (req, res, next) => {
  try {
    const { status, restaurantId } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (restaurantId && restaurantId !== 'all') filter.restaurant = restaurantId;

    const bookings = await TableBooking.find(filter)
      .populate('restaurant', 'name slug cuisine location')
      .populate('table', 'tableNumber capacity location status')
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
      await RestaurantTable.updateOne(
        { _id: booking.table, status: { $ne: 'maintenance' } },
        { $set: { status: 'occupied' } }
      );
    } else if (['Completed', 'Cancelled'].includes(status)) {
      await syncTableStatus(booking.table);
    }

    const populated = await TableBooking.findById(booking._id)
      .populate('restaurant', 'name slug cuisine location')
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
