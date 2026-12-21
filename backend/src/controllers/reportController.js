const {
  User,
  Staff,
  Room,
  RoomBooking,
  RestaurantOrder,
  Payment,
  FoodItem,
} = require('../models');
const { sendSuccess } = require('../utils/apiResponse');
const { roundCurrency } = require('../utils/pricing');

const getDashboardStats = async (_req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalCustomers,
      totalStaff,
      totalRooms,
      availableRooms,
      occupiedRooms,
      totalBookings,
      activeBookings,
      totalOrders,
      revenueStats,
      dailyRevenueStats,
      monthlyRevenueStats,
      salesByCategory,
      roomCategoryStats,
      recentBookings,
      recentOrders,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      Staff.countDocuments({ status: 'active' }),
      Room.countDocuments(),
      Room.countDocuments({ status: 'available' }),
      Room.countDocuments({ status: 'occupied' }),
      RoomBooking.countDocuments({ status: { $ne: 'Cancelled' } }),
      RoomBooking.countDocuments({ status: { $in: ['Confirmed', 'Checked-in'] } }),
      RestaurantOrder.countDocuments({ status: { $ne: 'Cancelled' } }),
      Payment.aggregate([
        { $match: { status: 'Paid' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'Paid', paidAt: { $gte: startOfToday } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'Paid', paidAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      RestaurantOrder.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $unwind: '$items' },
        {
          $lookup: {
            from: FoodItem.collection.name,
            localField: 'items.foodItem',
            foreignField: '_id',
            as: 'food',
          },
        },
        { $unwind: { path: '$food', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'categories',
            localField: 'food.category',
            foreignField: '_id',
            as: 'categoryDoc',
          },
        },
        { $unwind: { path: '$categoryDoc', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ['$categoryDoc.name', 'Other'] },
            revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
            unitsSold: { $sum: '$items.quantity' },
          },
        },
        { $sort: { revenue: -1 } },
      ]),
      Room.aggregate([
        {
          $group: {
            _id: '$category',
            total: { $sum: 1 },
            occupied: { $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, 1, 0] } },
            available: { $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      RoomBooking.find()
        .populate('user', 'name email')
        .populate('room', 'roomNumber title category')
        .sort({ createdAt: -1 })
        .limit(5),
      RestaurantOrder.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const totalRevenue = roundCurrency(revenueStats[0]?.total || 0);
    const dailyRevenue = roundCurrency(dailyRevenueStats[0]?.total || 0);
    const monthlyRevenue = roundCurrency(monthlyRevenueStats[0]?.total || 0);
    const occupancyRate =
      totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    return sendSuccess(
      res,
      {
        metrics: {
          totalCustomers,
          totalStaff,
          totalRooms,
          availableRooms,
          occupiedRooms,
          occupancyRate,
          totalBookings,
          activeBookings,
          restaurantOrders: totalOrders,
          totalRevenue,
          dailyRevenue,
          monthlyRevenue,
        },
        salesByCategory: salesByCategory.map((s) => ({
          category: s._id,
          revenue: roundCurrency(s.revenue),
          unitsSold: s.unitsSold,
        })),
        roomOccupancyByCategory: roomCategoryStats.map((r) => ({
          category: r._id,
          total: r.total,
          occupied: r.occupied,
          available: r.available,
        })),
        recentBookings,
        recentOrders,
      },
      'Dashboard metrics retrieved successfully'
    );
  } catch (err) {
    next(err);
  }
};

const getRevenueReport = async (req, res, next) => {
  try {
    const period = req.query.period === 'monthly' ? 'monthly' : 'daily';
    const now = new Date();
    const startDate =
      period === 'monthly'
        ? new Date(now.getFullYear(), now.getMonth() - 5, 1)
        : new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);

    const dateFormat = period === 'monthly' ? '%Y-%m' : '%Y-%m-%d';

    const [paymentTrend, bookingTrend, orderTrend] = await Promise.all([
      Payment.aggregate([
        { $match: { status: 'Paid', paidAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: dateFormat, date: '$paidAt' } },
            totalRevenue: { $sum: '$amount' },
            roomRevenue: {
              $sum: {
                $cond: [
                  { $in: ['$referenceType', ['room_booking', 'combined_bill']] },
                  '$amount',
                  0,
                ],
              },
            },
            restaurantRevenue: {
              $sum: {
                $cond: [{ $eq: ['$referenceType', 'restaurant_order'] }, '$amount', 0],
              },
            },
            transactions: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      RoomBooking.aggregate([
        { $match: { status: { $ne: 'Cancelled' }, createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
            bookings: { $sum: 1 },
            bookingValue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      RestaurantOrder.aggregate([
        { $match: { status: { $ne: 'Cancelled' }, createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
            orders: { $sum: 1 },
            orderValue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const mergedMap = new Map();
    const ensureKey = (label) => {
      if (!mergedMap.has(label)) {
        mergedMap.set(label, {
          period: label,
          totalRevenue: 0,
          roomRevenue: 0,
          restaurantRevenue: 0,
          bookings: 0,
          orders: 0,
        });
      }
      return mergedMap.get(label);
    };

    for (const p of paymentTrend) {
      const entry = ensureKey(p._id);
      entry.totalRevenue = roundCurrency(p.totalRevenue);
      entry.roomRevenue = roundCurrency(p.roomRevenue);
      entry.restaurantRevenue = roundCurrency(p.restaurantRevenue);
    }
    for (const b of bookingTrend) {
      const entry = ensureKey(b._id);
      entry.bookings = b.bookings;
    }
    for (const o of orderTrend) {
      const entry = ensureKey(o._id);
      entry.orders = o.orders;
    }

    const series = Array.from(mergedMap.values()).sort((a, b) =>
      a.period.localeCompare(b.period)
    );

    return sendSuccess(res, { period, series }, 'Revenue report retrieved successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardStats, getRevenueReport };
