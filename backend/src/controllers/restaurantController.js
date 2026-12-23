const { Restaurant, RestaurantTable, TableBooking } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const getRestaurants = async (req, res, next) => {
  try {
    const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
    const restaurants = await Restaurant.find(filter).sort({ createdAt: 1, name: 1 }).lean();

    const tableCounts = await RestaurantTable.aggregate([
      { $match: { isActive: true, restaurant: { $ne: null } } },
      {
        $group: {
          _id: '$restaurant',
          tableCount: { $sum: 1 },
          totalSeats: { $sum: '$capacity' },
        },
      },
    ]);
    const countMap = new Map(tableCounts.map((c) => [String(c._id), c]));

    const enriched = restaurants.map((r) => {
      const stats = countMap.get(String(r._id)) || { tableCount: 0, totalSeats: 0 };
      return {
        ...r,
        tableCount: stats.tableCount,
        totalSeats: stats.totalSeats,
      };
    });

    return sendSuccess(res, enriched, 'Restaurants retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const getRestaurantById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isObjectId = /^[a-f\d]{24}$/i.test(id);
    const restaurant = isObjectId
      ? await Restaurant.findById(id).lean()
      : await Restaurant.findOne({ slug: id.toLowerCase() }).lean();

    if (!restaurant) {
      return next(new AppError('Restaurant not found.', 404));
    }

    const tables = await RestaurantTable.find({
      restaurant: restaurant._id,
      isActive: true,
    })
      .sort({ tableNumber: 1 })
      .lean();

    return sendSuccess(res, { ...restaurant, tables }, 'Restaurant retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const createRestaurant = async (req, res, next) => {
  try {
    const {
      name,
      slug,
      cuisine,
      description,
      location,
      openingHours,
      priceRange,
      rating,
      image,
      specialties,
    } = req.body;

    const restaurant = await Restaurant.create({
      name: name.trim(),
      slug: slug ? slugify(slug) : slugify(name),
      cuisine: cuisine.trim(),
      description: description.trim(),
      location: location.trim(),
      openingHours: openingHours || '12:00 PM – 11:00 PM',
      priceRange: priceRange || '₹₹₹',
      rating: rating !== undefined ? Number(rating) : 4.7,
      image: image || '',
      specialties: Array.isArray(specialties) ? specialties : [],
    });

    return sendSuccess(res, restaurant, 'Restaurant created successfully', 201);
  } catch (err) {
    next(err);
  }
};

const updateRestaurant = async (req, res, next) => {
  try {
    const allowed = [
      'name',
      'slug',
      'cuisine',
      'description',
      'location',
      'openingHours',
      'priceRange',
      'rating',
      'image',
      'specialties',
      'isActive',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    if (updates.slug) updates.slug = slugify(updates.slug);

    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!restaurant) {
      return next(new AppError('Restaurant not found.', 404));
    }
    return sendSuccess(res, restaurant, 'Restaurant updated successfully');
  } catch (err) {
    next(err);
  }
};

const deleteRestaurant = async (req, res, next) => {
  try {
    const activeBooking = await TableBooking.findOne({
      restaurant: req.params.id,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    });
    if (activeBooking) {
      return next(new AppError('Cannot delete restaurant with active reservations.', 400));
    }
    const restaurant = await Restaurant.findByIdAndDelete(req.params.id);
    if (!restaurant) {
      return next(new AppError('Restaurant not found.', 404));
    }
    await RestaurantTable.updateMany({ restaurant: restaurant._id }, { $set: { restaurant: null } });
    return sendSuccess(res, null, 'Restaurant deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
};
