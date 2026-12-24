const { Room, FoodItem, Category } = require('../models');
const { AppError } = require('./apiResponse');

const normalizeUrlList = (input) => {
  if (!input) return [];
  const arr = Array.isArray(input) ? input : [input];
  return arr
    .map((u) => String(u || '').trim())
    .filter(Boolean);
};

// Strips query strings (e.g. ?w=800 vs ?w=900) and trailing slashes so
// resized variants of the exact same photo are caught as duplicates.
const canonicalMediaKey = (rawUrl) => {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '').toLowerCase();
  } catch {
    return trimmed.split('?')[0].split('#')[0].replace(/\/+$/, '').toLowerCase();
  }
};

/**
 * Ensures none of the supplied image URLs are duplicated within the payload
 * or already used by another Room, FoodItem, or Category document.
 */
const assertUniqueMediaUrls = async (
  rawUrls,
  { excludeRoomId = null, excludeFoodId = null, excludeCategoryId = null } = {}
) => {
  const urls = normalizeUrlList(rawUrls);
  if (urls.length === 0) return;

  const targetKeys = new Set();
  for (const url of urls) {
    const key = canonicalMediaKey(url);
    if (targetKeys.has(key)) {
      throw new AppError('Duplicate image detected in the same entry. Each photo must be unique.', 400);
    }
    targetKeys.add(key);
  }

  // Check against other Room documents
  const roomQuery = excludeRoomId ? { _id: { $ne: excludeRoomId } } : {};
  const rooms = await Room.find(roomQuery).select('roomNumber title images').lean();
  for (const room of rooms) {
    for (const img of room.images || []) {
      if (targetKeys.has(canonicalMediaKey(img))) {
        throw new AppError(
          `This photo is already used by Room ${room.roomNumber} (${room.title}). Please use a unique photo.`,
          400
        );
      }
    }
  }

  // Check against other FoodItem documents
  const foodQuery = excludeFoodId ? { _id: { $ne: excludeFoodId } } : {};
  const foods = await FoodItem.find(foodQuery).select('name image').lean();
  for (const food of foods) {
    if (food.image && targetKeys.has(canonicalMediaKey(food.image))) {
      throw new AppError(
        `This photo is already used by menu item "${food.name}". Please use a unique photo.`,
        400
      );
    }
  }

  // Check against Category documents
  const catQuery = excludeCategoryId ? { _id: { $ne: excludeCategoryId } } : {};
  const categories = await Category.find(catQuery).select('name image').lean();
  for (const cat of categories) {
    if (cat.image && targetKeys.has(canonicalMediaKey(cat.image))) {
      throw new AppError(
        `This photo is already used by category "${cat.name}". Please use a unique photo.`,
        400
      );
    }
  }
};

module.exports = { assertUniqueMediaUrls, normalizeUrlList, canonicalMediaKey };
