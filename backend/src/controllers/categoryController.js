const { Category, FoodItem } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { assertUniqueMediaUrls } = require('../utils/imageUniqueness');

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const getCategories = async (req, res, next) => {
  try {
    const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
    const categories = await Category.find(filter).sort({ displayOrder: 1, name: 1 });
    return sendSuccess(res, categories, 'Categories retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const { name, description, image, displayOrder, isActive } = req.body;
    const cleanImage = String(image || '').trim();
    if (cleanImage) {
      await assertUniqueMediaUrls([cleanImage]);
    }
    const category = await Category.create({
      name: name.trim(),
      slug: slugify(name),
      description: description || '',
      image: cleanImage,
      displayOrder: displayOrder ?? 0,
      isActive: isActive !== undefined ? isActive : true,
    });
    return sendSuccess(res, category, 'Category created successfully', 201);
  } catch (err) {
    next(err);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) {
      updates.name = req.body.name.trim();
      updates.slug = slugify(req.body.name);
    }
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.image !== undefined) {
      updates.image = String(req.body.image || '').trim();
      if (updates.image) {
        await assertUniqueMediaUrls([updates.image], { excludeCategoryId: req.params.id });
      }
    }
    if (req.body.displayOrder !== undefined) updates.displayOrder = req.body.displayOrder;
    if (req.body.isActive !== undefined) updates.isActive = req.body.isActive;

    const category = await Category.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!category) {
      return next(new AppError('Category not found.', 404));
    }
    return sendSuccess(res, category, 'Category updated successfully');
  } catch (err) {
    next(err);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const linkedFoods = await FoodItem.countDocuments({ category: req.params.id });
    if (linkedFoods > 0) {
      return next(
        new AppError('Cannot delete category that still has food items assigned to it.', 400)
      );
    }
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new AppError('Category not found.', 404));
    }
    return sendSuccess(res, null, 'Category deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
