const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Restaurant, RestaurantTable, TableBooking } = require('../models');

const RESTAURANTS_DATA = [
  {
    name: 'The Saffron Courtyard',
    slug: 'the-saffron-courtyard',
    cuisine: 'Royal North Indian & Mughlai',
    description:
      'Our signature heritage dining room serving slow-simmered dals, charcoal tandoor grills, and aromatic Awadhi dum biryanis under brass lanterns.',
    location: 'Ground Floor, Main Atrium',
    openingHours: '12:00 PM – 11:00 PM',
    priceRange: '₹₹₹',
    rating: 4.9,
    image:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80',
    specialties: ['Awadhi Dum Biryani', '24-Hour Dal Horizon', 'Truffle Paneer Tikka'],
  },
  {
    name: 'Azure Rooftop Grill',
    slug: 'azure-rooftop-grill',
    cuisine: 'Coastal Seafood & Charcoal Grill',
    description:
      'Open-air rooftop terrace overlooking the promenade, offering wood-grilled catch of the day, Malabar spices, and zero-proof botanical elixirs.',
    location: 'Level 8, Rooftop Terrace',
    openingHours: '05:30 PM – 11:30 PM',
    priceRange: '₹₹₹₹',
    rating: 4.8,
    image:
      'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1000&q=80',
    specialties: ['Malabar Pepper Prawns', 'Herb-Crusted Salmon', 'Sunset Mocktails'],
  },
  {
    name: 'Lotus Pavilion',
    slug: 'lotus-pavilion',
    cuisine: 'Pan-Asian & Dim Sum Kitchen',
    description:
      'Serene garden-facing pavilion celebrating delicate handmade dim sum, wok-tossed small plates, and comforting regional noodle bowls.',
    location: 'Garden Courtyard, East Wing',
    openingHours: '12:30 PM – 10:30 PM',
    priceRange: '₹₹₹',
    rating: 4.7,
    image:
      'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1000&q=80',
    specialties: ['Crispy Lotus Stem', 'Truffle Dim Sum', 'Thai Basil Noodles'],
  },
  {
    name: 'La Terrazza Bistro',
    slug: 'la-terrazza-bistro',
    cuisine: 'Artisanal Italian & Wood-Fired',
    description:
      'Sunlit courtyard bistro featuring handmade pastas, aged parmesan risottos, wood-fired sourdough pizzas, and European patisserie desserts.',
    location: 'West Wing, Level 2',
    openingHours: '11:30 AM – 11:00 PM',
    priceRange: '₹₹',
    rating: 4.8,
    image:
      'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=80',
    specialties: ['Wild Mushroom Risotto', 'Wood-Fired Burrata Pizza', 'Chocolate Fondant'],
  },
];

const EXTRA_TABLES = [
  { slug: 'the-saffron-courtyard', tableNumber: 'SC-04', capacity: 6, location: 'Private Lounge' },
  { slug: 'azure-rooftop-grill', tableNumber: 'AR-01', capacity: 2, location: 'Rooftop' },
  { slug: 'azure-rooftop-grill', tableNumber: 'AR-02', capacity: 8, location: 'Rooftop' },
  { slug: 'lotus-pavilion', tableNumber: 'LP-01', capacity: 2, location: 'Patio' },
  { slug: 'lotus-pavilion', tableNumber: 'LP-02', capacity: 4, location: 'Patio' },
  { slug: 'lotus-pavilion', tableNumber: 'LP-03', capacity: 6, location: 'Private Lounge' },
  { slug: 'la-terrazza-bistro', tableNumber: 'LT-01', capacity: 4, location: 'Main Dining' },
  { slug: 'la-terrazza-bistro', tableNumber: 'LT-02', capacity: 4, location: 'Patio' },
];

const migrate = async () => {
  await connectDB();
  console.log('Connected to MongoDB. Running non-destructive restaurant & table migration...');

  const restaurantMap = {};
  for (const data of RESTAURANTS_DATA) {
    const rest = await Restaurant.findOneAndUpdate(
      { slug: data.slug },
      { $setOnInsert: data },
      { new: true, upsert: true }
    );
    restaurantMap[data.slug] = rest;
    console.log(`Restaurant ready: ${rest.name} (${rest._id})`);
  }

  // Assign legacy tables (T-01..T-08) without breaking existing TableBooking / RestaurantOrder refs
  const legacyAssignment = {
    'T-01': 'the-saffron-courtyard',
    'T-03': 'the-saffron-courtyard',
    'T-04': 'the-saffron-courtyard',
    'T-02': 'la-terrazza-bistro',
    'T-05': 'la-terrazza-bistro',
    'T-06': 'azure-rooftop-grill',
    'T-08': 'azure-rooftop-grill',
    'T-07': 'lotus-pavilion',
  };

  for (const [tableNumber, slug] of Object.entries(legacyAssignment)) {
    const rest = restaurantMap[slug];
    await RestaurantTable.updateOne(
      { tableNumber, restaurant: null },
      { $set: { restaurant: rest._id } }
    );
  }

  // Ensure extra tables exist so every restaurant has 4 tables
  for (const t of EXTRA_TABLES) {
    const rest = restaurantMap[t.slug];
    const exists = await RestaurantTable.findOne({ tableNumber: t.tableNumber });
    if (!exists) {
      await RestaurantTable.create({
        restaurant: rest._id,
        tableNumber: t.tableNumber,
        capacity: t.capacity,
        location: t.location,
        status: 'available',
      });
      console.log(`Added table ${t.tableNumber} for ${rest.name}`);
    }
  }

  // Backfill restaurant on existing TableBooking documents
  const orphanBookings = await TableBooking.find({ restaurant: null }).lean();
  for (const b of orphanBookings) {
    const tbl = await RestaurantTable.findById(b.table).lean();
    if (tbl?.restaurant) {
      await TableBooking.updateOne({ _id: b._id }, { $set: { restaurant: tbl.restaurant } });
    }
  }

  // Sync every non-maintenance table's status against active Seated reservations
  const allTables = await RestaurantTable.find({ status: { $ne: 'maintenance' } });
  for (const tbl of allTables) {
    const hasSeated = await TableBooking.exists({ table: tbl._id, status: 'Seated' });
    const expected = hasSeated ? 'occupied' : 'available';
    if (tbl.status !== expected) {
      const oldStatus = tbl.status;
      tbl.status = expected;
      await tbl.save();
      console.log(`Synced table ${tbl.tableNumber}: ${oldStatus} -> ${expected}`);
    }
  }

  console.log('Migration complete!');
};

migrate()
  .then(() => mongoose.connection.close())
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
