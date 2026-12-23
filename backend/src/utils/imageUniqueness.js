const { Room, FoodItem } = require('../models');
const { AppError } = require('./apiResponse');

const normalizeUrlList = (input) => {
  if (!input) return [];
  const arr = Array.isArray(input) ? input : [input];
  return arr
    .map((u) => String(u || '').trim())
    .filter(Boolean);
};

/**
 * Ensures none of the supplied image URLs are duplicated within the payload
 * or already used by another Room or FoodItem document.
 */
const assertUniqueMediaUrls = async (
  rawUrls,
  { excludeRoomId = null, excludeFoodId = null } = {}
) => {
  const urls = normalizeUrlList(rawUrls);
  if (urls.length === 0) return;

  // Check duplicates inside the same submission
  const seen = new Set();
  for (const url of urls) {
    if (seen.has(url)) {
      throw new AppError('Duplicate image detected in the same entry. Each photo must be unique.', 400);
    }
    seen.add(url);
  }

  // Check against other Room documents
  const roomQuery = { images: { $in: urls } };
  if (excludeRoomId) roomQuery._id = { $ne: excludeRoomId };
  const duplicateRoom = await Room.findOne(roomQuery).select('roomNumber title').lean();
  if (duplicateRoom) {
    throw new AppError(
      `This photo is already used by Room ${duplicateRoom.roomNumber} (${duplicateRoom.title}). Please use a unique photo.`,
      400
    );
  }

  // Check against other FoodItem documents
  const foodQuery = { image: { $in: urls } };
  if (excludeFoodId) foodQuery._id = { $ne: excludeFoodId };
  const duplicateFood = await FoodItem.findOne(foodQuery).select('name').lean();
  if (duplicateFood) {
    throw new AppError(
      `This photo is already used by menu item "${duplicateFood.name}". Please use a unique photo.`,
      400
    );
  }
};

module.exports = { assertUniqueMediaUrls, normalizeUrlList };
