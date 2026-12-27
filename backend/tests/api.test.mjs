import crypto from 'crypto';
import { createRequire } from 'module';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_vitest';
process.env.RAZORPAY_KEY_ID = 'rzp_test_demo_key_id';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_demo_secret_key';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/grand_horizon_test';

const require = createRequire(import.meta.url);
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const {
  User,
  Staff,
  Room,
  RoomBooking,
  Category,
  FoodItem,
  Restaurant,
  RestaurantTable,
  TableBooking,
  RestaurantOrder,
  Payment,
  Invoice,
  Setting,
} = require('../src/models');

const loginAs = async (email, password = 'Password@123') => {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data.token;
};

describe('Grand Horizon Backend API — Booking Conflicts, Payments & RBAC', () => {
  let tokens = {};
  let room1;
  let category1;
  let food1;
  let customerUser;

  beforeAll(async () => {
    await connectDB(process.env.MONGO_URI);
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Staff.deleteMany({}),
      Room.deleteMany({}),
      RoomBooking.deleteMany({}),
      Category.deleteMany({}),
      FoodItem.deleteMany({}),
      Restaurant.deleteMany({}),
      RestaurantTable.deleteMany({}),
      TableBooking.deleteMany({}),
      RestaurantOrder.deleteMany({}),
      Payment.deleteMany({}),
      Invoice.deleteMany({}),
      Setting.deleteMany({}),
    ]);

    await Setting.create({
      key: 'global',
      taxRate: 5,
      cancellationCutoffHours: 24,
      coupons: [
        {
          code: 'WELCOME10',
          discountType: 'percentage',
          discountValue: 10,
          minOrderAmount: 500,
          maxDiscountAmount: 1500,
          isActive: true,
        },
      ],
    });

    const createdUsers = await User.create([
      { name: 'Admin', email: 'admin@test.com', password: 'Password@123', role: 'admin' },
      { name: 'Manager', email: 'manager@test.com', password: 'Password@123', role: 'restaurant_manager' },
      { name: 'Reception', email: 'reception@test.com', password: 'Password@123', role: 'receptionist' },
      { name: 'Kitchen', email: 'kitchen@test.com', password: 'Password@123', role: 'kitchen_staff' },
      { name: 'Customer', email: 'customer@test.com', password: 'Password@123', role: 'customer' },
      { name: 'Customer Two', email: 'customer2@test.com', password: 'Password@123', role: 'customer' },
    ]);
    customerUser = createdUsers[4];

    tokens = {
      admin: await loginAs('admin@test.com'),
      manager: await loginAs('manager@test.com'),
      receptionist: await loginAs('reception@test.com'),
      kitchen: await loginAs('kitchen@test.com'),
      customer: await loginAs('customer@test.com'),
      customer2: await loginAs('customer2@test.com'),
    };

    room1 = await Room.create({
      roomNumber: '101',
      title: 'Test Deluxe Suite',
      category: 'Deluxe',
      description: 'Luxury room for integration testing',
      nightlyPrice: 5000,
      capacity: 3,
      status: 'available',
    });

    category1 = await Category.create({
      name: 'Mains',
      slug: 'mains',
      description: 'Main courses',
    });

    food1 = await FoodItem.create({
      name: 'Butter Chicken',
      description: 'Creamy tomato curry',
      price: 600,
      category: category1._id,
      isAvailable: true,
    });
  });

  describe('1. Room Booking Conflict & Concurrency Prevention', () => {
    it('rejects overlapping date ranges against Confirmed or Checked-in bookings', async () => {
      const first = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          roomId: room1._id,
          location: 'mumbai',
          checkIn: '2027-02-10',
          checkOut: '2027-02-14',
          guests: 2,
        });
      expect(first.status).toBe(201);
      expect(first.body.data.status).toBe('Confirmed');

      // Overlapping range should fail with 409
      const overlap = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokens.customer2}`)
        .send({
          roomId: room1._id,
          location: 'mumbai',
          checkIn: '2027-02-12',
          checkOut: '2027-02-15',
          guests: 2,
        });
      expect(overlap.status).toBe(409);
      expect(overlap.body.success).toBe(false);

      // Adjacent non-overlapping range (starts on previous checkOut) should succeed
      const adjacent = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokens.customer2}`)
        .send({
          roomId: room1._id,
          location: 'mumbai',
          checkIn: '2027-02-14',
          checkOut: '2027-02-16',
          guests: 2,
        });
      expect(adjacent.status).toBe(201);
    });

    it('handles concurrent booking requests atomically so only one succeeds', async () => {
      const payload = {
        roomId: room1._id,
        location: 'mumbai',
        checkIn: '2027-03-01',
        checkOut: '2027-03-04',
        guests: 2,
      };

      const [res1, res2] = await Promise.all([
        request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${tokens.customer}`)
          .send(payload),
        request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${tokens.customer2}`)
          .send(payload),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const savedCount = await RoomBooking.countDocuments({
        room: room1._id,
        status: { $in: ['Confirmed', 'Checked-in'] },
      });
      expect(savedCount).toBe(1);
    });

    it('enforces cancellation cutoff hours for customers', async () => {
      const soonCheckIn = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      const soonCheckOut = new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString();

      const bookingRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          roomId: room1._id,
          location: 'mumbai',
          checkIn: soonCheckIn,
          checkOut: soonCheckOut,
          guests: 1,
        });
      expect(bookingRes.status).toBe(201);

      const cancelRes = await request(app)
        .delete(`/api/bookings/${bookingRes.body.data._id}`)
        .set('Authorization', `Bearer ${tokens.customer}`);
      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.message).toMatch(/24 hours/);
    });
  });

  describe('2. Razorpay Payment Creation & HMAC-SHA256 Verification', () => {
    it('computes authoritative amount server-side, rejects forged signatures, and accepts valid HMAC-SHA256', async () => {
      const bookingRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          roomId: room1._id,
          location: 'mumbai',
          checkIn: '2027-04-01',
          checkOut: '2027-04-03', // 2 nights * 5000 = 10000 + 5% GST = 10500
          guests: 2,
        });
      expect(bookingRes.status).toBe(201);
      const bookingId = bookingRes.body.data._id;

      const createPayRes = await request(app)
        .post('/api/payments/create')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          referenceType: 'room_booking',
          referenceId: bookingId,
        });
      expect(createPayRes.status).toBe(201);
      expect(createPayRes.body.data.payment.amount).toBe(10500);
      const rzpOrderId = createPayRes.body.data.razorpayOrder.id;

      // Attempt forged signature
      const badVerify = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          razorpay_order_id: rzpOrderId,
          razorpay_payment_id: 'pay_forged_123',
          razorpay_signature: 'invalid_signature_hex',
        });
      expect(badVerify.status).toBe(400);

      const failedPayment = await Payment.findOne({ razorpayOrderId: rzpOrderId });
      expect(failedPayment.status).toBe('Failed');

      // Now verify with genuine HMAC-SHA256 signature
      const paymentId = 'pay_valid_999';
      const validSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${rzpOrderId}|${paymentId}`)
        .digest('hex');

      const goodVerify = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          razorpay_order_id: rzpOrderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: validSignature,
        });
      expect(goodVerify.status).toBe(200);
      expect(goodVerify.body.data.payment.status).toBe('Paid');
      expect(goodVerify.body.data.invoice.paymentStatus).toBe('Paid');

      const updatedBooking = await RoomBooking.findById(bookingId);
      expect(updatedBooking.paymentStatus).toBe('Paid');
    });
  });

  describe('3. Role-Based Access Control (RBAC)', () => {
    it('blocks unauthenticated access to protected routes', async () => {
      const res = await request(app).get('/api/bookings/my');
      expect(res.status).toBe(401);
    });

    it('blocks customers from staff, menu management, booking management, and report endpoints', async () => {
      const checks = await Promise.all([
        request(app).get('/api/staff').set('Authorization', `Bearer ${tokens.customer}`),
        request(app).get('/api/bookings').set('Authorization', `Bearer ${tokens.customer}`),
        request(app)
          .post('/api/foods')
          .set('Authorization', `Bearer ${tokens.customer}`)
          .send({ name: 'X', description: 'Y', price: 100, category: category1._id }),
        request(app)
          .get('/api/reports/dashboard')
          .set('Authorization', `Bearer ${tokens.customer}`),
      ]);
      checks.forEach((res) => expect(res.status).toBe(403));
    });

    it('restricts Kitchen Staff to order status preparation updates only', async () => {
      const order = await RestaurantOrder.create({
        orderNumber: 'ORD-TEST-001',
        user: customerUser._id,
        items: [{ foodItem: food1._id, name: food1.name, price: 600, quantity: 1 }],
        subtotal: 600,
        taxRate: 5,
        taxAmount: 30,
        totalAmount: 630,
        status: 'Confirmed',
      });

      const prepRes = await request(app)
        .put(`/api/orders/${order._id}/status`)
        .set('Authorization', `Bearer ${tokens.kitchen}`)
        .send({ status: 'Preparing' });
      expect(prepRes.status).toBe(200);
      expect(prepRes.body.data.status).toBe('Preparing');

      const servedRes = await request(app)
        .put(`/api/orders/${order._id}/status`)
        .set('Authorization', `Bearer ${tokens.kitchen}`)
        .send({ status: 'Served' });
      expect(servedRes.status).toBe(403);

      const reportsRes = await request(app)
        .get('/api/reports/dashboard')
        .set('Authorization', `Bearer ${tokens.kitchen}`);
      expect(reportsRes.status).toBe(403);
    });

    it('allows Restaurant Manager menu CRUD and reports, but blocks staff/room management', async () => {
      const createFoodRes = await request(app)
        .post('/api/foods')
        .set('Authorization', `Bearer ${tokens.manager}`)
        .send({
          name: 'Paneer Lababdar',
          description: 'Rich spiced gravy',
          price: 480,
          category: category1._id,
        });
      expect(createFoodRes.status).toBe(201);

      const reportRes = await request(app)
        .get('/api/reports/dashboard')
        .set('Authorization', `Bearer ${tokens.manager}`);
      expect(reportRes.status).toBe(200);

      const staffRes = await request(app)
        .get('/api/staff')
        .set('Authorization', `Bearer ${tokens.manager}`);
      expect(staffRes.status).toBe(403);

      const roomCreateRes = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${tokens.manager}`)
        .send({
          roomNumber: '999',
          title: 'Unauthorized',
          category: 'Single',
          description: 'Test',
          nightlyPrice: 1000,
          capacity: 1,
        });
      expect(roomCreateRes.status).toBe(403);
    });

    it('allows Receptionist room check-in but blocks Admin-only staff management', async () => {
      const bookingRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          roomId: room1._id,
          location: 'mumbai',
          checkIn: '2027-05-10',
          checkOut: '2027-05-12',
          guests: 1,
        });
      expect(bookingRes.status).toBe(201);

      const checkInRes = await request(app)
        .put(`/api/bookings/${bookingRes.body.data._id}/status`)
        .set('Authorization', `Bearer ${tokens.receptionist}`)
        .send({ status: 'Checked-in' });
      expect(checkInRes.status).toBe(200);
      expect(checkInRes.body.data.status).toBe('Checked-in');

      const staffRes = await request(app)
        .get('/api/staff')
        .set('Authorization', `Bearer ${tokens.receptionist}`);
      expect(staffRes.status).toBe(403);
    });
  });

  describe('4. Past-Date Validation, Restaurants & Table Release on Completion', () => {
    it('rejects past check-in dates for room bookings and availability checks', async () => {
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const bookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          roomId: room1._id,
          location: 'mumbai',
          checkIn: yesterday,
          checkOut: tomorrow,
          guests: 1,
        });
      expect(bookRes.status).toBe(400);
      expect(bookRes.body.message).toMatch(/today or a future date/i);

      const availRes = await request(app).get(
        `/api/rooms/availability?checkIn=${yesterday}&checkOut=${tomorrow}`
      );
      expect(availRes.status).toBe(400);
    });

    it('lets guests reserve a table at a specific restaurant, rejects past dates, and frees the table after completion', async () => {
      const rest = await Restaurant.create({
        name: 'The Saffron Courtyard',
        slug: 'the-saffron-courtyard',
        cuisine: 'North Indian',
        description: 'Signature dining room',
        location: 'Ground Floor',
      });
      const table = await RestaurantTable.create({
        restaurant: rest._id,
        tableNumber: 'SC-01',
        capacity: 4,
        location: 'Main Dining',
        status: 'available',
      });

      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      // List restaurants
      const listRes = await request(app).get('/api/restaurants');
      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(1);
      expect(listRes.body.data[0].tableCount).toBe(1);

      // Past reservation date rejected
      const pastRes = await request(app)
        .post('/api/tables/book')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          restaurantId: rest._id,
          location: 'mumbai',
          tableId: table._id,
          reservationDate: yesterday,
          timeSlot: '19:30',
          partySize: 2,
        });
      expect(pastRes.status).toBe(400);

      // Future reservation succeeds
      const bookRes = await request(app)
        .post('/api/tables/book')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          restaurantId: rest._id,
          location: 'mumbai',
          tableId: table._id,
          reservationDate: tomorrow,
          timeSlot: '19:30',
          partySize: 2,
        });
      expect(bookRes.status).toBe(201);
      expect(String(bookRes.body.data.restaurant._id)).toBe(String(rest._id));
      const bookingId = bookRes.body.data._id;

      // Seat guest -> table becomes occupied
      const seatRes = await request(app)
        .put(`/api/tables/bookings/${bookingId}/status`)
        .set('Authorization', `Bearer ${tokens.manager}`)
        .send({ status: 'Seated' });
      expect(seatRes.status).toBe(200);
      expect(seatRes.body.data.table.status).toBe('occupied');

      // Complete reservation -> table becomes available again
      const completeRes = await request(app)
        .put(`/api/tables/bookings/${bookingId}/status`)
        .set('Authorization', `Bearer ${tokens.manager}`)
        .send({ status: 'Completed' });
      expect(completeRes.status).toBe(200);
      expect(completeRes.body.data.table.status).toBe('available');

      const dbTable = await RestaurantTable.findById(table._id);
      expect(dbTable.status).toBe('available');

      // Slot is available again in GET /api/tables
      const slotCheck = await request(app).get(
        `/api/tables?restaurantId=${rest._id}&date=${tomorrow}&timeSlot=19:30&partySize=2`
      );
      expect(slotCheck.status).toBe(200);
      expect(slotCheck.body.data[0].isAvailableForSlot).toBe(true);
    });

    it('applies location pricing to rooms and food orders with 5% GST', async () => {
      const locsRes = await request(app).get('/api/locations');
      expect(locsRes.status).toBe(200);
      expect(locsRes.body.data.taxRate).toBe(5);
      expect(locsRes.body.data.locations.length).toBeGreaterThanOrEqual(5);

      // Room list in Goa (1.15x): 5000 -> 5750
      const goaRooms = await request(app).get('/api/rooms?location=goa');
      expect(goaRooms.status).toBe(200);
      expect(goaRooms.body.data[0].nightlyPrice).toBe(5750);

      // Room booking in Goa: 2 nights * 5750 = 11500 + 5% GST (575) = 12075
      const goaBooking = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          roomId: room1._id,
          checkIn: '2027-06-10',
          checkOut: '2027-06-12',
          guests: 2,
          location: 'goa',
        });
      expect(goaBooking.status).toBe(201);
      expect(goaBooking.body.data.location).toBe('goa');
      expect(goaBooking.body.data.pricePerNight).toBe(5750);
      expect(goaBooking.body.data.taxRate).toBe(5);
      expect(goaBooking.body.data.taxAmount).toBe(575);
      expect(goaBooking.body.data.totalAmount).toBe(12075);

      // Food order in Bengaluru (0.9x): 600 -> 540 * 2 = 1080 + 5% GST (54) = 1134
      const blrOrder = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          location: 'bengaluru',
          orderType: 'takeaway',
          items: [{ foodItemId: food1._id, quantity: 2 }],
        });
      expect(blrOrder.status).toBe(201);
      expect(blrOrder.body.data.location).toBe('bengaluru');
      expect(blrOrder.body.data.items[0].price).toBe(540);
      expect(blrOrder.body.data.taxRate).toBe(5);
      expect(blrOrder.body.data.taxAmount).toBe(54);
      expect(blrOrder.body.data.totalAmount).toBe(1134);
    });
  });

  describe('5. Admin Controls — Unique Photos, Booking/Cart Blocks & Monthly Profit/Loss', () => {
    it('prevents duplicate photos across rooms and menu items', async () => {
      const sharedUrl = 'https://images.unsplash.com/photo-unique-test-99999';

      const roomRes = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({
          roomNumber: '501',
          title: 'Unique Photo Suite',
          category: 'Deluxe',
          description: 'Suite with unique image',
          nightlyPrice: 7000,
          capacity: 2,
          images: [sharedUrl],
        });
      expect(roomRes.status).toBe(201);

      // Same photo on another room -> rejected
      const dupRoomRes = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({
          roomNumber: '502',
          title: 'Duplicate Photo Suite',
          category: 'Deluxe',
          description: 'Tries to reuse photo',
          nightlyPrice: 7000,
          capacity: 2,
          images: [sharedUrl],
        });
      expect(dupRoomRes.status).toBe(400);

      // Same photo on a food item -> rejected
      const dupFoodRes = await request(app)
        .post('/api/foods')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({
          name: 'Reused Photo Dish',
          description: 'Tries to reuse room photo',
          price: 450,
          category: category1._id,
          image: sharedUrl,
        });
      expect(dupFoodRes.status).toBe(400);
    });

    it('blocks admin accounts from booking rooms, adding to cart, and placing orders', async () => {
      const bookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({
          roomId: room1._id,
          checkIn: '2027-07-01',
          checkOut: '2027-07-03',
          guests: 1,
        });
      expect(bookRes.status).toBe(403);

      const cartRes = await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({ foodItemId: food1._id, quantity: 1 });
      expect(cartRes.status).toBe(403);

      const orderRes = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({ orderType: 'dine_in', items: [{ foodItemId: food1._id, quantity: 1 }] });
      expect(orderRes.status).toBe(403);
    });

    it('exposes monthly profit/loss vs staff salaries exclusively to admin', async () => {
      const adminUser = await User.findOne({ email: 'admin@test.com' });
      const mgrUser = await User.findOne({ email: 'manager@test.com' });

      await Staff.create([
        {
          user: adminUser._id,
          employeeId: 'EMP-T1',
          role: 'admin',
          department: 'Executive',
          salary: 100000,
          status: 'active',
        },
        {
          user: mgrUser._id,
          employeeId: 'EMP-T2',
          role: 'restaurant_manager',
          department: 'Dining',
          salary: 50000,
          status: 'active',
        },
      ]);

      await Payment.create({
        user: customerUser._id,
        referenceType: 'restaurant_order',
        referenceId: new mongoose.Types.ObjectId(),
        razorpayOrderId: 'order_pl_test_1',
        razorpayPaymentId: 'pay_pl_test_1',
        amount: 20000,
        status: 'Paid',
        paidAt: new Date(),
      });

      // Admin sees full profit/loss vs salaries
      const adminDash = await request(app)
        .get('/api/reports/dashboard')
        .set('Authorization', `Bearer ${tokens.admin}`);
      expect(adminDash.status).toBe(200);
      expect(adminDash.body.data.adminFinancials).toBeTruthy();
      expect(adminDash.body.data.adminFinancials.monthlyStaffSalaries).toBe(150000);
      expect(adminDash.body.data.adminFinancials.monthlyNetProfit).toBe(-130000);
      expect(adminDash.body.data.adminFinancials.profitStatus).toBe('Loss');

      // Manager does NOT see adminFinancials
      const mgrDash = await request(app)
        .get('/api/reports/dashboard')
        .set('Authorization', `Bearer ${tokens.manager}`);
      expect(mgrDash.status).toBe(200);
      expect(mgrDash.body.data.adminFinancials).toBeUndefined();
    });

    it('requires a selected location before booking a room or reserving a table', async () => {
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const dayAfter = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const roomNoLoc = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          roomId: room1._id,
          checkIn: tomorrow,
          checkOut: dayAfter,
          guests: 1,
        });
      expect(roomNoLoc.status).toBe(400);
      expect(roomNoLoc.body.message).toMatch(/select a location/i);

      const tableNoLoc = await request(app)
        .post('/api/tables/book')
        .set('Authorization', `Bearer ${tokens.customer}`)
        .send({
          reservationDate: tomorrow,
          timeSlot: '19:30',
          partySize: 2,
        });
      expect(tableNoLoc.status).toBe(400);
      expect(tableNoLoc.body.message).toMatch(/select a location/i);
    });
  });

  describe('Password Reset Flow', () => {
    it('generates a reset token, rejects invalid tokens, and allows login with the new password', async () => {
      const unknownRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'nobody@grandhorizon.com' });
      expect(unknownRes.status).toBe(404);

      const forgotRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'customer@grandhorizon.com' });
      expect(forgotRes.status).toBe(200);
      expect(forgotRes.body.data.resetToken).toBeTruthy();

      const badReset = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: 'invalid-token-value', newPassword: 'NewPassword@123' });
      expect(badReset.status).toBe(400);

      const resetRes = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: forgotRes.body.data.resetToken,
          newPassword: 'NewPassword@123',
        });
      expect(resetRes.status).toBe(200);

      // Old password fails, new password succeeds
      const oldLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'customer@grandhorizon.com', password: 'Password@123' });
      expect(oldLogin.status).toBe(401);

      const newLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'customer@grandhorizon.com', password: 'NewPassword@123' });
      expect(newLogin.status).toBe(200);
      expect(newLogin.body.data.token).toBeTruthy();

      // Reusing the same token fails
      const reuseRes = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: forgotRes.body.data.resetToken,
          newPassword: 'AnotherPassword@123',
        });
      expect(reuseRes.status).toBe(400);
    });
  });
});
