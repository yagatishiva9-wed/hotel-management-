const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { FoodItem, Category, Room } = require('../models');
const { canonicalMediaKey } = require('./imageUniqueness');

const FOOD_IMAGE_UPDATES = {
  'Crispy Lotus Stem & Honey Chili': '/images/menu/crispy-lotus-stem.jpg',
  '24-Hour Dal Horizon': '/images/menu/dal-horizon.jpg',
  'Subz Zafrani Pulao': '/images/menu/subz-zafrani-pulao.jpg',
  'Saffron Pistachio Rasmalai': '/images/menu/saffron-rasmalai.jpg',
  'Kesar Badam Thandai': '/images/menu/kesar-badam-thandai.jpg',
};

const CATEGORY_IMAGE_UPDATES = {
  'Royal Biryani & Rice':
    'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80',
};

const applyUpdatesToDb = async (connLabel, models) => {
  console.log(`\nUpdating images on ${connLabel}...`);
  for (const [name, image] of Object.entries(FOOD_IMAGE_UPDATES)) {
    const res = await models.FoodItem.updateOne({ name }, { $set: { image } });
    console.log(`  Food "${name}" -> ${image} (matched: ${res.matchedCount}, modified: ${res.modifiedCount})`);
  }
  for (const [name, image] of Object.entries(CATEGORY_IMAGE_UPDATES)) {
    const res = await models.Category.updateOne({ name }, { $set: { image } });
    console.log(`  Category "${name}" -> ${image} (matched: ${res.matchedCount}, modified: ${res.modifiedCount})`);
  }

  // Verify zero duplicate canonical keys across all rooms, categories, and food items
  const seen = new Map();
  const duplicates = [];
  const check = (label, url) => {
    if (!url) return;
    const key = canonicalMediaKey(url);
    if (seen.has(key)) {
      duplicates.push(`${label} duplicates ${seen.get(key)} (${key})`);
    } else {
      seen.set(key, label);
    }
  };

  for (const r of await models.Room.find().select('roomNumber title images').lean()) {
    for (const img of r.images || []) check(`Room ${r.roomNumber}`, img);
  }
  for (const c of await models.Category.find().select('name image').lean()) {
    check(`Category "${c.name}"`, c.image);
  }
  for (const f of await models.FoodItem.find().select('name image').lean()) {
    check(`Food "${f.name}"`, f.image);
  }

  if (duplicates.length > 0) {
    console.error(`  DUPLICATES FOUND on ${connLabel}:`, duplicates);
  } else {
    console.log(`  ZERO duplicates across ${seen.size} Room/Category/Food images on ${connLabel}!`);
  }
};

const run = async () => {
  await connectDB();
  await applyUpdatesToDb('Atlas (configured MONGO_URI)', { FoodItem, Category, Room });
  await mongoose.disconnect();

  try {
    const localConn = await mongoose
      .createConnection('mongodb://127.0.0.1:27017/grand_horizon')
      .asPromise();
    const localModels = {
      FoodItem: localConn.model('FoodItem', FoodItem.schema),
      Category: localConn.model('Category', Category.schema),
      Room: localConn.model('Room', Room.schema),
    };
    await applyUpdatesToDb('Local MongoDB (grand_horizon)', localModels);
    await localConn.close();
  } catch (err) {
    console.warn('Skipped local MongoDB update:', err.message);
  }
};

run().catch((err) => {
  console.error('Image update failed:', err);
  process.exit(1);
});
