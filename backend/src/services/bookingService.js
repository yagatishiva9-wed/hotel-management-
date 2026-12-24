const crypto = require('crypto');
const mongoose = require('mongoose');
const { Room, RoomBooking, Invoice, Payment } = require('../models');
const { canUseTransactions } = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { nextSequenceNumber, getOrCreateSettings } = require('../utils/sequences');
const { calculatePricing } = require('../utils/pricing');
const { applyLocationPrice, resolveLocation } = require('../utils/locations');

// In-process per-room queue so concurrent async requests serialize cleanly
const roomQueues = new Map();

const withInProcessRoomLock = async (roomId, fn) => {
  const key = String(roomId);
  const previous = roomQueues.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  roomQueues.set(key, previous.then(() => current));

  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (roomQueues.get(key) === current) {
      roomQueues.delete(key);
    }
  }
};

const acquireDbRoomLock = async (roomId) => {
  const token = crypto.randomUUID();
  const maxAttempts = 25;
  for (let i = 0; i < maxAttempts; i += 1) {
    const now = new Date();
    const lockUntil = new Date(now.getTime() + 10000);
    const locked = await Room.findOneAndUpdate(
      {
        _id: roomId,
        $or: [{ bookingLockUntil: null }, { bookingLockUntil: { $lt: now } }],
      },
      {
        $set: { bookingLockToken: token, bookingLockUntil: lockUntil },
      },
      { new: true }
    );
    if (locked) {
      return token;
    }
    await new Promise((r) => setTimeout(r, 40));
  }
  throw new AppError('Room is currently being booked by another guest. Please retry.', 409);
};

const releaseDbRoomLock = async (roomId, token) => {
  await Room.updateOne(
    { _id: roomId, bookingLockToken: token },
    { $set: { bookingLockToken: null, bookingLockUntil: null } }
  );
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

const parseBookingDates = (checkInInput, checkOutInput, { allowPast = false } = {}) => {
  const checkIn = new Date(checkInInput);
  const checkOut = new Date(checkOutInput);

  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
    throw new AppError('Invalid check-in or check-out date.', 400);
  }

  if (!allowPast && isDateBeforeToday(checkInInput, checkIn)) {
    throw new AppError('Check-in date must be today or a future date.', 400);
  }

  // Normalize to start of UTC day for consistent date comparisons
  const normalizedIn = new Date(
    Date.UTC(checkIn.getUTCFullYear(), checkIn.getUTCMonth(), checkIn.getUTCDate(), 12, 0, 0)
  );
  const normalizedOut = new Date(
    Date.UTC(checkOut.getUTCFullYear(), checkOut.getUTCMonth(), checkOut.getUTCDate(), 11, 0, 0)
  );

  const diffDays = Math.round(
    (Date.UTC(checkOut.getUTCFullYear(), checkOut.getUTCMonth(), checkOut.getUTCDate()) -
      Date.UTC(checkIn.getUTCFullYear(), checkIn.getUTCMonth(), checkIn.getUTCDate())) /
      (24 * 60 * 60 * 1000)
  );

  if (diffDays < 1) {
    throw new AppError('Check-out date must be at least 1 night after check-in date.', 400);
  }

  return { checkIn: normalizedIn, checkOut: normalizedOut, nights: diffDays };
};

const findConflictingBooking = async ({
  roomId,
  checkIn,
  checkOut,
  excludeBookingId = null,
  session = null,
}) => {
  const query = {
    room: roomId,
    status: { $in: ['Confirmed', 'Checked-in'] },
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
  };
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }
  const finder = RoomBooking.findOne(query);
  if (session) finder.session(session);
  return finder;
};

const runWithRoomLockAndTx = async (roomId, workFn) => {
  return withInProcessRoomLock(roomId, async () => {
    const token = await acquireDbRoomLock(roomId);
    try {
      if (canUseTransactions()) {
        const session = await mongoose.startSession();
        try {
          let result;
          await session.withTransaction(async () => {
            result = await workFn(session);
          });
          return result;
        } finally {
          await session.endSession();
        }
      }
      return await workFn(null);
    } finally {
      await releaseDbRoomLock(roomId, token);
    }
  });
};

const markRoomReservedIfFree = async (roomId, session = null) => {
  const update = { $set: { status: 'reserved' } };
  return session
    ? Room.updateOne({ _id: roomId, status: 'available' }, update, { session })
    : Room.updateOne({ _id: roomId, status: 'available' }, update);
};

const createRoomBookingAtomic = async ({
  userId,
  roomId,
  checkInInput,
  checkOutInput,
  guests,
  location = 'mumbai',
  specialRequests = '',
  couponCode = '',
  initialStatus = 'Confirmed',
}) => {
  const { checkIn, checkOut, nights } = parseBookingDates(checkInInput, checkOutInput);

  const room = await Room.findById(roomId);
  if (!room) {
    throw new AppError('Room not found.', 404);
  }
  if (room.status === 'maintenance') {
    throw new AppError('This room is currently under maintenance and cannot be booked.', 400);
  }
  if (Number(guests) > room.capacity) {
    throw new AppError(
      `Room ${room.roomNumber} supports up to ${room.capacity} guests.`,
      400
    );
  }

  const resolvedLoc = resolveLocation(location);
  const effectivePricePerNight = applyLocationPrice(room.nightlyPrice, resolvedLoc.code);
  const subtotal = effectivePricePerNight * nights;
  const pricing = await calculatePricing({ subtotal, couponCode });

  return runWithRoomLockAndTx(room._id, async (session) => {
    const conflict = await findConflictingBooking({
      roomId: room._id,
      checkIn,
      checkOut,
      session,
    });
    if (conflict) {
      throw new AppError(
        `Room ${room.roomNumber} is already booked (${conflict.status}) for the selected dates.`,
        409
      );
    }

    const bookingNumber = await nextSequenceNumber('bookingSequence', 'BK', session);
    const payload = {
      bookingNumber,
      user: userId,
      room: room._id,
      checkIn,
      checkOut,
      nights,
      guests: Number(guests),
      pricePerNight: effectivePricePerNight,
      subtotal: pricing.subtotal,
      location: resolvedLoc.code,
      taxRate: pricing.taxRate,
      taxAmount: pricing.taxAmount,
      discountAmount: pricing.discountAmount,
      couponCode: pricing.couponCode,
      totalAmount: pricing.totalAmount,
      status: initialStatus,
      specialRequests,
    };

    const [created] = session
      ? await RoomBooking.create([payload], { session })
      : [await RoomBooking.create(payload)];

    if (initialStatus === 'Confirmed') {
      await markRoomReservedIfFree(room._id, session);
    }

    return created;
  });
};

const transitionBookingStatusAtomic = async ({
  bookingId,
  targetStatus,
  actorUser,
  cancelReason = '',
}) => {
  const existing = await RoomBooking.findById(bookingId);
  if (!existing) {
    throw new AppError('Booking not found.', 404);
  }

  const allowedTransitions = {
    Pending: ['Confirmed', 'Cancelled'],
    Confirmed: ['Checked-in', 'Cancelled'],
    'Checked-in': ['Checked-out'],
    'Checked-out': [],
    Cancelled: [],
  };

  if (!allowedTransitions[existing.status]?.includes(targetStatus)) {
    throw new AppError(
      `Cannot change booking status from ${existing.status} to ${targetStatus}.`,
      400
    );
  }

  if (targetStatus === 'Cancelled' && actorUser.role === 'customer') {
    if (String(existing.user) !== String(actorUser._id)) {
      throw new AppError('You can only cancel your own bookings.', 403);
    }
    const settings = await getOrCreateSettings();
    const cutoffMs = settings.cancellationCutoffHours * 60 * 60 * 1000;
    if (existing.checkIn.getTime() - Date.now() < cutoffMs) {
      throw new AppError(
        `Cancellations must be made at least ${settings.cancellationCutoffHours} hours before check-in.`,
        400
      );
    }
  }

  return runWithRoomLockAndTx(existing.room, async (session) => {
    const bookingQuery = RoomBooking.findById(bookingId);
    if (session) bookingQuery.session(session);
    const booking = await bookingQuery;

    if (targetStatus === 'Confirmed' || targetStatus === 'Checked-in') {
      const conflict = await findConflictingBooking({
        roomId: booking.room,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        excludeBookingId: booking._id,
        session,
      });
      if (conflict) {
        throw new AppError(
          'Cannot confirm booking because another Confirmed or Checked-in booking overlaps these dates.',
          409
        );
      }
    }

    booking.status = targetStatus;
    if (targetStatus === 'Confirmed') {
      await markRoomReservedIfFree(booking.room, session);
    } else if (targetStatus === 'Checked-in') {
      booking.checkedInAt = new Date();
      await Room.updateOne({ _id: booking.room }, { $set: { status: 'occupied' } }, { session });
    } else if (targetStatus === 'Checked-out') {
      booking.checkedOutAt = new Date();
      await Room.updateOne({ _id: booking.room }, { $set: { status: 'cleaning' } }, { session });
    } else if (targetStatus === 'Cancelled') {
      booking.cancelledAt = new Date();
      booking.cancelReason = cancelReason || 'Cancelled by user';
      if (booking.paymentStatus === 'Paid') {
        booking.paymentStatus = 'Refunded';
        await Payment.updateMany(
          { referenceType: 'room_booking', referenceId: booking._id, status: 'Paid' },
          { $set: { status: 'Refunded', refundedAt: new Date() } },
          { session }
        );
        await Invoice.updateMany(
          { roomBooking: booking._id, paymentStatus: 'Paid' },
          { $set: { paymentStatus: 'Refunded' } },
          { session }
        );
      }
      await Room.updateOne(
        { _id: booking.room, status: 'reserved' },
        { $set: { status: 'available' } },
        { session }
      );
    }

    await booking.save({ session });
    return booking;
  });
};

module.exports = {
  parseBookingDates,
  findConflictingBooking,
  createRoomBookingAtomic,
  transitionBookingStatusAtomic,
  runWithRoomLockAndTx,
};
