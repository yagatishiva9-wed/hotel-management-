const { FoodItem, Category } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { applyLocationPrice, resolveLocation } = require('../utils/locations');
const { assertUniqueMediaUrls } = require('../utils/imageUniqueness');

const decorateFoodPrice = (food, locationParam) => {
  const obj = typeof food.toObject === 'function' ? food.toObject() : { ...food };
  if (!locationParam) return obj;
  const loc = resolveLocation(locationParam);
  return {
    ...obj,
    basePrice: obj.price,
    price: applyLocationPrice(obj.price, loc.code),
    location: loc.code,
  };
};

const getFoods = async (req, res, next) => {
  try {
    const { category, search, isVegetarian, availableOnly, spiceLevel, location } = req.query;
    const filter = {};

    if (category && category !== 'All') filter.category = category;
    if (isVegetarian === 'true') filter.isVegetarian = true;
    if (availableOnly === 'true') filter.isAvailable = true;
    if (spiceLevel && spiceLevel !== 'All') filter.spiceLevel = spiceLevel;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const foods = await FoodItem.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 });

    return sendSuccess(
      res,
      foods.map((f) => decorateFoodPrice(f, location)),
      'Food items retrieved successfully'
    );
  } catch (err) {
    next(err);
  }
};

const getFoodById = async (req, res, next) => {
  try {
    const food = await FoodItem.findById(req.params.id).populate('category', 'name slug');
    if (!food) {
      return next(new AppError('Food item not found.', 404));
    }
    return sendSuccess(res, decorateFoodPrice(food, req.query.location), 'Food item retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const createFood = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      category,
      image,
      isAvailable,
      isVegetarian,
      spiceLevel,
      preparationTimeMinutes,
      tags,
    } = req.body;

    const categoryDoc = await Category.findById(category);
    if (!categoryDoc) {
      return next(new AppError('Referenced category does not exist.', 404));
    }

    const cleanImage = String(image || '').trim();
    if (cleanImage) {
      await assertUniqueMediaUrls([cleanImage]);
    }

    const food = await FoodItem.create({
      name: name.trim(),
      description: description.trim(),
      price: Number(price),
      category,
      image: cleanImage,
      isAvailable: isAvailable !== undefined ? isAvailable : true,
      isVegetarian: Boolean(isVegetarian),
      spiceLevel: spiceLevel || 'Mild',
      preparationTimeMinutes: preparationTimeMinutes ? Number(preparationTimeMinutes) : 20,
      tags: Array.isArray(tags) ? tags : [],
    });

    const populated = await FoodItem.findById(food._id).populate('category', 'name slug');
    return sendSuccess(res, populated, 'Food item created successfully', 201);
  } catch (err) {
    next(err);
  }
};

const updateFood = async (req, res, next) => {
  try {
    const allowed = [
      'name',
      'description',
      'price',
      'category',
      'image',
      'isAvailable',
      'isVegetarian',
      'spiceLevel',
      'preparationTimeMinutes',
      'tags',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (updates.category) {
      const cat = await Category.findById(updates.category);
      if (!cat) {
        return next(new AppError('Referenced category does not exist.', 404));
      }
    }

    if (updates.image !== undefined) {
      updates.image = String(updates.image || '').trim();
      if (updates.image) {
        await assertUniqueMediaUrls([updates.image], { excludeFoodId: req.params.id });
      }
    }

    const food = await FoodItem.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('category', 'name slug');

    if (!food) {
      return next(new AppError('Food item not found.', 404));
    }

    return sendSuccess(res, food, 'Food item updated successfully');
  } catch (err) {
    next(err);
  }
};

const deleteFood = async (req, res, next) => {
  try {
    const food = await FoodItem.findByIdAndDelete(req.params.id);
    if (!food) {
      return next(new AppError('Food item not found.', 404));
    }
    return sendSuccess(res, null, 'Food item deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { getFoods, getFoodById, createFood, updateFood, deleteFood };
