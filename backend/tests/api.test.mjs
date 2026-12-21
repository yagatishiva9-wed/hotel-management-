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
      RestaurantOrder.deleteMany({}),
      Payment.deleteMany({}),
      Invoice.deleteMany({}),
      Setting.deleteMany({}),
    ]);

    await Setting.create({
      key: 'global',
      taxRate: 12,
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
          checkIn: '2027-02-14',
          checkOut: '2027-02-16',
          guests: 2,
        });
      expect(adjacent.status).toBe(201);
    });

    it('handles concurrent booking requests atomically so only one succeeds', async () => {
      const payload = {
        roomId: room1._id,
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
          checkIn: '2027-04-01',
          checkOut: '2027-04-03', // 2 nights * 5000 = 10000 + 12% GST = 11200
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
      expect(createPayRes.body.data.payment.amount).toBe(11200);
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
        taxRate: 12,
        taxAmount: 72,
        totalAmount: 672,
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
});
