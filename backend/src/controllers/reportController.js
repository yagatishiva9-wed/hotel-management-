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

const getDashboardStats = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const isAdmin = req.user?.role === 'admin';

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
      monthlySalesBookingStats,
      monthlySalesOrderStats,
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
        {
          $group: {
            _id: null,
            total: { $sum: '$amount' },
            hotelTotal: {
              $sum: {
                $cond: [
                  { $in: ['$referenceType', ['room_booking', 'combined_bill', 'room_service']] },
                  '$amount',
                  0,
                ],
              },
            },
            restaurantTotal: {
              $sum: {
                $cond: [{ $eq: ['$referenceType', 'restaurant_order'] }, '$amount', 0],
              },
            },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: 'Paid', paidAt: { $gte: startOfToday } } },
        {
          $group: {
            _id: null,
            total: { $sum: '$amount' },
            hotelTotal: {
              $sum: {
                $cond: [
                  { $in: ['$referenceType', ['room_booking', 'combined_bill', 'room_service']] },
                  '$amount',
                  0,
                ],
              },
            },
            restaurantTotal: {
              $sum: {
                $cond: [{ $eq: ['$referenceType', 'restaurant_order'] }, '$amount', 0],
              },
            },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: 'Paid', paidAt: { $gte: startOfMonth } } },
        {
          $group: {
            _id: null,
            total: { $sum: '$amount' },
            hotelTotal: {
              $sum: {
                $cond: [
                  { $in: ['$referenceType', ['room_booking', 'combined_bill', 'room_service']] },
                  '$amount',
                  0,
                ],
              },
            },
            restaurantTotal: {
              $sum: {
                $cond: [{ $eq: ['$referenceType', 'restaurant_order'] }, '$amount', 0],
              },
            },
          },
        },
      ]),
      RoomBooking.aggregate([
        { $match: { status: { $ne: 'Cancelled' }, createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
      ]),
      RestaurantOrder.aggregate([
        { $match: { status: { $ne: 'Cancelled' }, createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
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
    const totalHotelRevenue = roundCurrency(revenueStats[0]?.hotelTotal || 0);
    const totalRestaurantRevenue = roundCurrency(revenueStats[0]?.restaurantTotal || 0);
    const dailyRevenue = roundCurrency(dailyRevenueStats[0]?.total || 0);
    const monthlyRevenue = roundCurrency(monthlyRevenueStats[0]?.total || 0);
    const monthlyHotelRevenue = roundCurrency(monthlyRevenueStats[0]?.hotelTotal || 0);
    const monthlyRestaurantRevenue = roundCurrency(monthlyRevenueStats[0]?.restaurantTotal || 0);
    const monthlyHotelSales = roundCurrency(monthlySalesBookingStats[0]?.total || 0);
    const monthlyRestaurantSales = roundCurrency(monthlySalesOrderStats[0]?.total || 0);
    const occupancyRate =
      totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    // Month-end Profit / Loss strictly calculated and returned for Admin accounts only
    let adminFinancials = null;
    if (isAdmin) {
      const activeStaffDocs = await Staff.find({ status: 'active' })
        .populate('user', 'name email role')
        .sort({ salary: -1 })
        .lean();

      const staffPayroll = activeStaffDocs.map((s) => ({
        _id: s._id,
        employeeId: s.employeeId,
        name: s.user?.name || 'Staff Member',
        email: s.user?.email || '',
        role: s.role,
        department: s.department,
        salary: roundCurrency(s.salary || 0),
      }));

      const monthlyStaffSalaries = roundCurrency(
        staffPayroll.reduce((sum, s) => sum + s.salary, 0)
      );
      const monthlySalesTotal = roundCurrency(monthlyHotelSales + monthlyRestaurantSales);
      const monthlyNetProfit = roundCurrency(monthlyRevenue - monthlyStaffSalaries);
      const profitStatus =
        monthlyNetProfit > 0 ? 'Profit' : monthlyNetProfit < 0 ? 'Loss' : 'Break-even';
      const profitMarginPercent =
        monthlyRevenue > 0
          ? roundCurrency((monthlyNetProfit / monthlyRevenue) * 100)
          : 0;

      const monthLabel = now.toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      });

      adminFinancials = {
        monthLabel,
        monthlyHotelRevenue,
        monthlyRestaurantRevenue,
        monthlyRevenue,
        monthlyHotelSales,
        monthlyRestaurantSales,
        monthlySalesTotal,
        monthlyStaffSalaries,
        activeStaffCount: staffPayroll.length,
        monthlyNetProfit,
        profitStatus,
        profitMarginPercent,
        staffPayroll,
      };
    }

    const payload = {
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
        totalHotelRevenue,
        totalRestaurantRevenue,
        dailyRevenue,
        monthlyRevenue,
        monthlyHotelRevenue,
        monthlyRestaurantRevenue,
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
    };

    if (adminFinancials) {
      payload.adminFinancials = adminFinancials;
    }

    return sendSuccess(res, payload, 'Dashboard metrics retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const getRevenueReport = async (req, res, next) => {
  try {
    const period = req.query.period === 'monthly' ? 'monthly' : 'daily';
    const isAdmin = req.user?.role === 'admin';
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
                  { $in: ['$referenceType', ['room_booking', 'combined_bill', 'room_service']] },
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

    let monthlyStaffSalaries = 0;
    if (isAdmin && period === 'monthly') {
      const salaryAgg = await Staff.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: null, total: { $sum: '$salary' } } },
      ]);
      monthlyStaffSalaries = roundCurrency(salaryAgg[0]?.total || 0);
    }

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

    const series = Array.from(mergedMap.values())
      .sort((a, b) => a.period.localeCompare(b.period))
      .map((entry) =>
        isAdmin && period === 'monthly'
          ? {
              ...entry,
              staffSalaries: monthlyStaffSalaries,
              netProfit: roundCurrency(entry.totalRevenue - monthlyStaffSalaries),
            }
          : entry
      );

    const responseData = { period, series };
    if (isAdmin && period === 'monthly') {
      responseData.monthlyStaffSalaries = monthlyStaffSalaries;
    }

    return sendSuccess(res, responseData, 'Revenue report retrieved successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardStats, getRevenueReport };
