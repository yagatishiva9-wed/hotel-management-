const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const {
  User,
  Staff,
  Room,
  RoomBooking,
  Category,
  FoodItem,
  Cart,
  Restaurant,
  RestaurantTable,
  TableBooking,
  RestaurantOrder,
  RoomServiceRequest,
  Payment,
  Invoice,
  Review,
  Setting,
} = require('../models');

const seedData = async () => {
  await connectDB();
  console.log('Connected to MongoDB. Clearing existing collections...');

  await Promise.all([
    User.deleteMany({}),
    Staff.deleteMany({}),
    Room.deleteMany({}),
    RoomBooking.deleteMany({}),
    Category.deleteMany({}),
    FoodItem.deleteMany({}),
    Cart.deleteMany({}),
    Restaurant.deleteMany({}),
    RestaurantTable.deleteMany({}),
    TableBooking.deleteMany({}),
    RestaurantOrder.deleteMany({}),
    RoomServiceRequest.deleteMany({}),
    Payment.deleteMany({}),
    Invoice.deleteMany({}),
    Review.deleteMany({}),
    Setting.deleteMany({}),
  ]);

  // 1. Settings
  await Setting.create({
    key: 'global',
    taxRate: 5,
    cancellationCutoffHours: 24,
    invoiceSequence: 3,
    bookingSequence: 3,
    orderSequence: 3,
    reservationSequence: 2,
    serviceSequence: 2,
    coupons: [
      {
        code: 'WELCOME10',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 500,
        maxDiscountAmount: 1500,
        isActive: true,
      },
      {
        code: 'STAY500',
        discountType: 'fixed',
        discountValue: 500,
        minOrderAmount: 3000,
        maxDiscountAmount: 500,
        isActive: true,
      },
      {
        code: 'FEAST15',
        discountType: 'percentage',
        discountValue: 15,
        minOrderAmount: 1200,
        maxDiscountAmount: 800,
        isActive: true,
      },
    ],
  });

  // 2. Users (password hashed via pre-save hook with bcrypt cost 12)
  const demoPassword = 'Password@123';
  const users = await User.create([
    {
      name: 'Vikramaditya Mehta',
      email: 'admin@grandhorizon.com',
      password: demoPassword,
      phone: '+91 98200 11001',
      role: 'admin',
      address: '14 Marine Drive, Mumbai',
    },
    {
      name: 'Ananya Deshmukh',
      email: 'manager@grandhorizon.com',
      password: demoPassword,
      phone: '+91 98200 11002',
      role: 'restaurant_manager',
      address: '22 Colaba Causeway, Mumbai',
    },
    {
      name: 'Rohan Kapoor',
      email: 'reception@grandhorizon.com',
      password: demoPassword,
      phone: '+91 98200 11003',
      role: 'receptionist',
      address: '8 Worli Sea Face, Mumbai',
    },
    {
      name: 'Chef Kabir Oberoi',
      email: 'kitchen@grandhorizon.com',
      password: demoPassword,
      phone: '+91 98200 11004',
      role: 'kitchen_staff',
      address: '45 Bandra West, Mumbai',
    },
    {
      name: 'Aarav Sharma',
      email: 'customer@grandhorizon.com',
      password: demoPassword,
      phone: '+91 98111 22334',
      role: 'customer',
      address: '102 Golf Links, New Delhi',
    },
    {
      name: 'Priya Nair',
      email: 'priya@example.com',
      password: demoPassword,
      phone: '+91 98450 55667',
      role: 'customer',
      address: '77 Indiranagar, Bengaluru',
    },
    {
      name: 'Arjun Malhotra',
      email: 'arjun@example.com',
      password: demoPassword,
      phone: '+91 98765 43210',
      role: 'customer',
      address: '19 Koregaon Park, Pune',
    },
  ]);

  const [adminUser, managerUser, receptionUser, kitchenUser, customer1, customer2, customer3] = users;

  // 3. Staff Records
  await Staff.create([
    {
      user: adminUser._id,
      employeeId: 'EMP-001',
      role: 'admin',
      department: 'Executive Management',
      shift: 'Flexible',
      salary: 145000,
      status: 'active',
      emergencyContact: '+91 98200 99001',
    },
    {
      user: managerUser._id,
      employeeId: 'EMP-002',
      role: 'restaurant_manager',
      department: 'Food & Beverage',
      shift: 'Morning',
      salary: 85000,
      status: 'active',
      emergencyContact: '+91 98200 99002',
    },
    {
      user: receptionUser._id,
      employeeId: 'EMP-003',
      role: 'receptionist',
      department: 'Front Desk & Concierge',
      shift: 'Morning',
      salary: 52000,
      status: 'active',
      emergencyContact: '+91 98200 99003',
    },
    {
      user: kitchenUser._id,
      employeeId: 'EMP-004',
      role: 'kitchen_staff',
      department: 'Culinary Kitchen',
      shift: 'Afternoon',
      salary: 72000,
      status: 'active',
      emergencyContact: '+91 98200 99004',
    },
  ]);

  // 4. Rooms
  const rooms = await Room.create([
    {
      roomNumber: '101',
      title: 'Classic Heritage Single',
      category: 'Single',
      description:
        'A serene sanctuary designed for the solo traveler, featuring bespoke teak furnishings, crisp Egyptian cotton linens, and a sunlit workspace.',
      nightlyPrice: 3200,
      capacity: 1,
      floor: 1,
      amenities: ['High-Speed Wi-Fi', 'Smart TV', 'Work Desk', 'Rain Shower', 'Espresso Maker', '24/7 Room Service'],
      images: [
        'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'available',
      averageRating: 4.5,
      reviewCount: 1,
    },
    {
      roomNumber: '102',
      title: 'Garden Courtyard Single',
      category: 'Single',
      description:
        'Overlooking our manicured courtyard, this intimate single suite blends warm brass accents with acoustic tranquility.',
      nightlyPrice: 3500,
      capacity: 1,
      floor: 1,
      amenities: ['Garden View', 'High-Speed Wi-Fi', 'Rain Shower', 'In-Room Safe', 'Mini Bar'],
      images: [
        'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'available',
    },
    {
      roomNumber: '201',
      title: 'Grand Horizon Double',
      category: 'Double',
      description:
        'Spacious double accommodation featuring a plush king bed, lounge seating, and panoramic city skyline views.',
      nightlyPrice: 5400,
      capacity: 2,
      floor: 2,
      amenities: ['King Bed', 'City View', 'High-Speed Wi-Fi', '55" Smart TV', 'Soaking Tub', 'Breakfast Included'],
      images: [
        'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'occupied',
      averageRating: 5,
      reviewCount: 1,
    },
    {
      roomNumber: '202',
      title: 'Twin Velvet Double',
      category: 'Double',
      description:
        'Two handcrafted queen beds dressed in fine percale, ideal for colleagues or companions seeking refined comfort.',
      nightlyPrice: 5600,
      capacity: 2,
      floor: 2,
      amenities: ['Twin Queen Beds', 'High-Speed Wi-Fi', 'Coffee Bar', 'Smart Climate Control', 'Lounge Seating'],
      images: [
        'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'available',
    },
    {
      roomNumber: '301',
      title: 'Imperial Deluxe Suite',
      category: 'Deluxe',
      description:
        'Elevated luxury with a separate marble-clad parlor, private balcony, and bespoke evening turndown service.',
      nightlyPrice: 8900,
      capacity: 3,
      floor: 3,
      amenities: ['Private Balcony', 'Marble Bathroom', 'Jacuzzi Tub', 'Butler Service', 'Nespresso Machine', 'Airport Transfer'],
      images: [
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'available',
      averageRating: 5,
      reviewCount: 1,
    },
    {
      roomNumber: '302',
      title: 'Ambassador Deluxe Corner',
      category: 'Deluxe',
      description:
        'Floor-to-ceiling wrap-around windows bathe this corner suite in golden hour light, paired with curated art and lounge.',
      nightlyPrice: 9500,
      capacity: 3,
      floor: 3,
      amenities: ['Wrap-Around View', 'Walk-in Closet', 'Sound System', 'Complimentary Spa Access', 'Dining Alcove'],
      images: [
        'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'available',
    },
    {
      roomNumber: '401',
      title: 'Royal Family Residence',
      category: 'Family',
      description:
        'Two interconnecting bedrooms, a sunlit dining nook, and kid-friendly amenities crafted for effortless family stays.',
      nightlyPrice: 12500,
      capacity: 5,
      floor: 4,
      amenities: ['2 Bedrooms', 'Dining Area', 'Kitchenette', 'Board Games', '2 Bathrooms', 'Complimentary Breakfast'],
      images: [
        'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'available',
    },
    {
      roomNumber: '402',
      title: 'Penthouse Family Pavilion',
      category: 'Family',
      description:
        'Our signature penthouse residence with private terrace dining, panoramic vistas, and dedicated concierge support.',
      nightlyPrice: 15800,
      capacity: 6,
      floor: 4,
      amenities: ['Private Terrace', '3 Beds', 'Private Bar', 'Dedicated Concierge', 'Bathtub', 'High-Speed Wi-Fi'],
      images: [
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'maintenance',
    },
  ]);

  // 5. Food Categories
  const categories = await Category.create([
    {
      name: 'Appetizers & Starters',
      slug: 'appetizers-starters',
      description: 'Artisanal small plates, tandoor grills, and crisp seasonal bites.',
      image: 'https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=800&q=80',
      displayOrder: 1,
    },
    {
      name: 'Artisanal Mains',
      slug: 'artisanal-mains',
      description: 'Slow-simmered curries, grilled coastal seafood, and heritage roasts.',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
      displayOrder: 2,
    },
    {
      name: 'Royal Biryani & Rice',
      slug: 'royal-biryani-rice',
      description: 'Saffron-infused basmati creations sealed in dum handis.',
      image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
      displayOrder: 3,
    },
    {
      name: 'Desserts & Patisserie',
      slug: 'desserts-patisserie',
      description: 'Handcrafted Indian sweets and European patisserie classics.',
      image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80',
      displayOrder: 4,
    },
    {
      name: 'Signature Beverages',
      slug: 'signature-beverages',
      description: 'Cold-pressed botanicals, single-origin coffees, and zero-proof elixirs.',
      image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80',
      displayOrder: 5,
    },
  ]);

  const [catStarters, catMains, catBiryani, catDesserts, catBeverages] = categories;

  // 6. Food Items
  const foodItems = await FoodItem.create([
    {
      name: 'Truffle Paneer Tikka',
      description: 'Charcoal-grilled cottage cheese marinated with black truffle oil, hung curd, and Kashmiri chili.',
      price: 460,
      category: catStarters._id,
      image: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      spiceLevel: 'Medium',
      preparationTimeMinutes: 18,
      tags: ['Chef Special', 'Gluten-Free'],
      averageRating: 5,
      reviewCount: 1,
    },
    {
      name: 'Crispy Lotus Stem & Honey Chili',
      description: 'Wok-tossed lotus root glazed in wildflower honey, toasted sesame, and scallions.',
      price: 420,
      category: catStarters._id,
      image: 'https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      spiceLevel: 'Medium',
      preparationTimeMinutes: 15,
      tags: ['Vegan'],
    },
    {
      name: 'Malabar Pepper Prawns',
      description: 'Wild tiger prawns pan-seared with Tellicherry black peppercorns, curry leaves, and garlic butter.',
      price: 680,
      category: catStarters._id,
      image: 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=900&q=80',
      isVegetarian: false,
      spiceLevel: 'Hot',
      preparationTimeMinutes: 16,
      tags: ['Seafood', 'Spicy'],
    },
    {
      name: 'Old Delhi Butter Chicken',
      description: 'Tandoor-roasted chicken tikka simmered in velvety smoked tomato makhani gravy with fenugreek.',
      price: 640,
      category: catMains._id,
      image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=80',
      isVegetarian: false,
      spiceLevel: 'Mild',
      preparationTimeMinutes: 25,
      tags: ['Bestseller'],
      averageRating: 5,
      reviewCount: 1,
    },
    {
      name: '24-Hour Dal Horizon',
      description: 'Slow-simmered black urad lentils finished overnight with white butter, ginger juliennes, and cream.',
      price: 520,
      category: catMains._id,
      image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      spiceLevel: 'Mild',
      preparationTimeMinutes: 20,
      tags: ['Signature', 'Vegetarian'],
    },
    {
      name: 'Herb-Crusted Atlantic Salmon',
      description: 'Pan-roasted salmon fillet over saffron cauliflower puree with charred asparagus and lemon caper jus.',
      price: 980,
      category: catMains._id,
      image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=80',
      isVegetarian: false,
      spiceLevel: 'None',
      preparationTimeMinutes: 24,
      tags: ['Healthy', 'Chef Special'],
    },
    {
      name: 'Wild Mushroom & Truffle Risotto',
      description: 'Carnaroli rice slow-cooked with porcini broth, aged parmesan, and roasted shiitake.',
      price: 720,
      category: catMains._id,
      image: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      spiceLevel: 'None',
      preparationTimeMinutes: 22,
      tags: ['Vegetarian'],
    },
    {
      name: 'Awadhi Dum Mutton Biryani',
      description: 'Aged basmati rice layered with tender slow-braised lamb, caramelized onions, rose water, and saffron.',
      price: 790,
      category: catBiryani._id,
      image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
      isVegetarian: false,
      spiceLevel: 'Medium',
      preparationTimeMinutes: 28,
      tags: ['Signature'],
    },
    {
      name: 'Subz Zafrani Pulao',
      description: 'Fragrant saffron basmati tossed with seasonal baby vegetables, toasted cashews, and mint raita.',
      price: 540,
      category: catBiryani._id,
      image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      spiceLevel: 'Mild',
      preparationTimeMinutes: 20,
      tags: ['Vegetarian'],
    },
    {
      name: 'Valrhona Dark Chocolate Fondant',
      description: 'Warm molten 70% dark chocolate cake paired with Madagascar vanilla bean gelato.',
      price: 450,
      category: catDesserts._id,
      image: 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      spiceLevel: 'None',
      preparationTimeMinutes: 15,
      tags: ['Popular'],
    },
    {
      name: 'Saffron Pistachio Rasmalai',
      description: 'Delicate poached cottage cheese medallions steeped in cardamom-saffron reduced milk.',
      price: 380,
      category: catDesserts._id,
      image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      spiceLevel: 'None',
      preparationTimeMinutes: 10,
      tags: ['Traditional'],
    },
    {
      name: 'Smoked Cinnamon Old Fashioned (Zero-Proof)',
      description: 'Botanical spice infusion with barrel-aged maple, bitters, and torched cinnamon bark.',
      price: 340,
      category: catBeverages._id,
      image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      spiceLevel: 'None',
      preparationTimeMinutes: 6,
      tags: ['Mocktail'],
    },
    {
      name: 'Kesar Badam Thandai',
      description: 'Chilled almond and saffron milk infused with rose petals, fennel, and crushed peppercorns.',
      price: 290,
      category: catBeverages._id,
      image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      spiceLevel: 'None',
      preparationTimeMinutes: 8,
      tags: ['Traditional'],
    },
    {
      name: 'Single-Origin Pour Over Coffee',
      description: 'Chikmagalur estate Arabica brewed tableside with notes of dark cocoa and roasted hazelnut.',
      price: 260,
      category: catBeverages._id,
      image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      spiceLevel: 'None',
      preparationTimeMinutes: 7,
      tags: ['Artisanal'],
    },
  ]);

  // 7. Restaurants & Restaurant Tables
  const restaurants = await Restaurant.create([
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
  ]);

  const [restSaffron, restAzure, restLotus, restTerrazza] = restaurants;

  const tables = await RestaurantTable.create([
    { restaurant: restSaffron._id, tableNumber: 'SC-01', capacity: 2, location: 'Main Dining', status: 'occupied' },
    { restaurant: restSaffron._id, tableNumber: 'SC-02', capacity: 4, location: 'Main Dining', status: 'available' },
    { restaurant: restSaffron._id, tableNumber: 'SC-03', capacity: 6, location: 'Main Dining', status: 'available' },
    { restaurant: restSaffron._id, tableNumber: 'SC-04', capacity: 8, location: 'Private Lounge', status: 'available' },

    { restaurant: restAzure._id, tableNumber: 'AR-01', capacity: 2, location: 'Rooftop', status: 'available' },
    { restaurant: restAzure._id, tableNumber: 'AR-02', capacity: 4, location: 'Rooftop', status: 'available' },
    { restaurant: restAzure._id, tableNumber: 'AR-03', capacity: 6, location: 'Rooftop', status: 'available' },
    { restaurant: restAzure._id, tableNumber: 'AR-04', capacity: 8, location: 'Rooftop', status: 'available' },

    { restaurant: restLotus._id, tableNumber: 'LP-01', capacity: 2, location: 'Patio', status: 'available' },
    { restaurant: restLotus._id, tableNumber: 'LP-02', capacity: 4, location: 'Patio', status: 'available' },
    { restaurant: restLotus._id, tableNumber: 'LP-03', capacity: 6, location: 'Private Lounge', status: 'available' },
    { restaurant: restLotus._id, tableNumber: 'LP-04', capacity: 8, location: 'Private Lounge', status: 'available' },

    { restaurant: restTerrazza._id, tableNumber: 'LT-01', capacity: 2, location: 'Patio', status: 'available' },
    { restaurant: restTerrazza._id, tableNumber: 'LT-02', capacity: 4, location: 'Main Dining', status: 'available' },
    { restaurant: restTerrazza._id, tableNumber: 'LT-03', capacity: 6, location: 'Patio', status: 'available' },
    { restaurant: restTerrazza._id, tableNumber: 'LT-04', capacity: 4, location: 'Patio', status: 'available' },
  ]);

  // 8. Sample Room Bookings
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const pastCheckIn = new Date(now.getTime() - 10 * dayMs);
  const pastCheckOut = new Date(now.getTime() - 8 * dayMs);
  const activeCheckIn = new Date(now.getTime() - 1 * dayMs);
  const activeCheckOut = new Date(now.getTime() + 2 * dayMs);
  const futureCheckIn = new Date(now.getTime() + 5 * dayMs);
  const futureCheckOut = new Date(now.getTime() + 8 * dayMs);

  const bookings = await RoomBooking.create([
    {
      bookingNumber: 'BK-2026-0001',
      user: customer2._id,
      room: rooms[0]._id, // 101
      checkIn: pastCheckIn,
      checkOut: pastCheckOut,
      nights: 2,
      guests: 1,
      pricePerNight: 3200,
      subtotal: 6400,
      taxRate: 5,
      taxAmount: 320,
      discountAmount: 0,
      totalAmount: 6720,
      status: 'Checked-out',
      paymentStatus: 'Paid',
      checkedInAt: pastCheckIn,
      checkedOutAt: pastCheckOut,
    },
    {
      bookingNumber: 'BK-2026-0002',
      user: customer1._id,
      room: rooms[2]._id, // 201 (occupied)
      checkIn: activeCheckIn,
      checkOut: activeCheckOut,
      nights: 3,
      guests: 2,
      pricePerNight: 5400,
      subtotal: 16200,
      taxRate: 5,
      taxAmount: 810,
      discountAmount: 0,
      totalAmount: 17010,
      status: 'Checked-in',
      paymentStatus: 'Unpaid',
      specialRequests: 'High floor preference, late checkout if possible',
      checkedInAt: activeCheckIn,
    },
    {
      bookingNumber: 'BK-2026-0003',
      user: customer3._id,
      room: rooms[4]._id, // 301
      checkIn: futureCheckIn,
      checkOut: futureCheckOut,
      nights: 3,
      guests: 2,
      pricePerNight: 8900,
      subtotal: 26700,
      taxRate: 5,
      taxAmount: 1235,
      discountAmount: 2000,
      couponCode: 'WELCOME10',
      totalAmount: 25935,
      status: 'Confirmed',
      paymentStatus: 'Paid',
      specialRequests: 'Anniversary setup requested',
    },
  ]);

  // 9. Sample Restaurant Orders
  const orders = await RestaurantOrder.create([
    {
      orderNumber: 'ORD-2026-0001',
      user: customer2._id,
      orderType: 'dine_in',
      table: tables[2]._id,
      items: [
        { foodItem: foodItems[0]._id, name: foodItems[0].name, price: 460, quantity: 1, notes: 'Extra mint chutney' },
        { foodItem: foodItems[3]._id, name: foodItems[3].name, price: 640, quantity: 2, notes: '' },
      ],
      subtotal: 1740,
      taxRate: 5,
      taxAmount: 87,
      discountAmount: 0,
      totalAmount: 1827,
      status: 'Served',
      paymentStatus: 'Paid',
    },
    {
      orderNumber: 'ORD-2026-0002',
      user: customer1._id,
      orderType: 'room_service',
      roomBooking: bookings[1]._id,
      items: [
        { foodItem: foodItems[7]._id, name: foodItems[7].name, price: 790, quantity: 1, notes: 'Less spicy' },
        { foodItem: foodItems[11]._id, name: foodItems[11].name, price: 340, quantity: 2, notes: '' },
      ],
      subtotal: 1470,
      taxRate: 5,
      taxAmount: 73.5,
      discountAmount: 0,
      totalAmount: 1543.5,
      status: 'Preparing',
      paymentStatus: 'Unpaid',
      specialInstructions: 'Deliver to Room 201',
    },
    {
      orderNumber: 'ORD-2026-0003',
      user: customer3._id,
      orderType: 'takeaway',
      items: [
        { foodItem: foodItems[4]._id, name: foodItems[4].name, price: 520, quantity: 1, notes: '' },
        { foodItem: foodItems[9]._id, name: foodItems[9].name, price: 450, quantity: 1, notes: '' },
      ],
      subtotal: 970,
      taxRate: 5,
      taxAmount: 48.5,
      discountAmount: 0,
      totalAmount: 1018.5,
      status: 'Pending',
      paymentStatus: 'Unpaid',
    },
  ]);

  // 10. Sample Table Bookings
  await TableBooking.create([
    {
      reservationNumber: 'TBL-2026-0001',
      user: customer1._id,
      restaurant: restTerrazza._id,
      table: tables[14]._id,
      reservationDate: new Date(now.getTime() + dayMs),
      timeSlot: '19:30',
      partySize: 5,
      guestName: customer1.name,
      guestPhone: customer1.phone,
      specialRequests: 'Patio candlelit seating',
      status: 'Confirmed',
    },
    {
      reservationNumber: 'TBL-2026-0002',
      user: customer2._id,
      restaurant: restSaffron._id,
      table: tables[0]._id,
      reservationDate: now,
      timeSlot: '20:00',
      partySize: 2,
      guestName: customer2.name,
      guestPhone: customer2.phone,
      status: 'Seated',
    },
  ]);

  // 11. Sample Room Service Requests
  await RoomServiceRequest.create([
    {
      requestNumber: 'RS-2026-0001',
      user: customer1._id,
      roomBooking: bookings[1]._id,
      room: rooms[2]._id,
      serviceType: 'laundry',
      description: 'Express pressing for 2 formal suits',
      chargeAmount: 450,
      paymentStatus: 'Unpaid',
      status: 'Completed',
      assignedTo: receptionUser._id,
      completedAt: now,
    },
    {
      requestNumber: 'RS-2026-0002',
      user: customer1._id,
      roomBooking: bookings[1]._id,
      room: rooms[2]._id,
      serviceType: 'extra_towels',
      description: '2 extra bath sheets and bathrobes',
      chargeAmount: 0,
      paymentStatus: 'Paid',
      status: 'Pending',
    },
  ]);

  // 12. Sample Payments & Invoices
  const inv1 = await Invoice.create({
    invoiceNumber: 'INV-2026-0001',
    user: customer2._id,
    invoiceType: 'room_booking',
    roomBooking: bookings[0]._id,
    lineItems: [
      { description: 'Classic Heritage Single (Room 101) × 2 nights', category: 'Accommodation', quantity: 2, unitPrice: 3200, total: 6400 },
    ],
    subtotal: 6400,
    discountAmount: 0,
    taxRate: 5,
    taxAmount: 320,
    totalAmount: 6720,
    paymentStatus: 'Paid',
    issuedAt: pastCheckOut,
  });

  const pay1 = await Payment.create({
    user: customer2._id,
    referenceType: 'room_booking',
    referenceId: bookings[0]._id,
    invoice: inv1._id,
    razorpayOrderId: 'order_seed_0001',
    razorpayPaymentId: 'pay_seed_0001',
    razorpaySignature: 'verified_seed_sig_0001',
    amount: 6720,
    currency: 'INR',
    status: 'Paid',
    paidAt: pastCheckOut,
  });
  inv1.payment = pay1._id;
  await inv1.save();

  const inv2 = await Invoice.create({
    invoiceNumber: 'INV-2026-0002',
    user: customer2._id,
    invoiceType: 'restaurant_order',
    restaurantOrders: [orders[0]._id],
    lineItems: [
      { description: 'Truffle Paneer Tikka', category: 'Restaurant', quantity: 1, unitPrice: 460, total: 460 },
      { description: 'Old Delhi Butter Chicken', category: 'Restaurant', quantity: 2, unitPrice: 640, total: 1280 },
    ],
    subtotal: 1740,
    discountAmount: 0,
    taxRate: 5,
    taxAmount: 87,
    totalAmount: 1827,
    paymentStatus: 'Paid',
    issuedAt: now,
  });

  const pay2 = await Payment.create({
    user: customer2._id,
    referenceType: 'restaurant_order',
    referenceId: orders[0]._id,
    invoice: inv2._id,
    razorpayOrderId: 'order_seed_0002',
    razorpayPaymentId: 'pay_seed_0002',
    razorpaySignature: 'verified_seed_sig_0002',
    amount: 1827,
    currency: 'INR',
    status: 'Paid',
    paidAt: now,
  });
  inv2.payment = pay2._id;
  await inv2.save();

  const inv3 = await Invoice.create({
    invoiceNumber: 'INV-2026-0003',
    user: customer3._id,
    invoiceType: 'room_booking',
    roomBooking: bookings[2]._id,
    lineItems: [
      { description: 'Imperial Deluxe Suite (Room 301) × 3 nights', category: 'Accommodation', quantity: 3, unitPrice: 8900, total: 26700 },
    ],
    subtotal: 26700,
    discountAmount: 2000,
    couponCode: 'WELCOME10',
    taxRate: 5,
    taxAmount: 1235,
    totalAmount: 25935,
    paymentStatus: 'Paid',
    issuedAt: now,
  });

  const pay3 = await Payment.create({
    user: customer3._id,
    referenceType: 'room_booking',
    referenceId: bookings[2]._id,
    invoice: inv3._id,
    razorpayOrderId: 'order_seed_0003',
    razorpayPaymentId: 'pay_seed_0003',
    razorpaySignature: 'verified_seed_sig_0003',
    amount: 25935,
    currency: 'INR',
    status: 'Paid',
    paidAt: now,
  });
  inv3.payment = pay3._id;
  await inv3.save();

  // 13. Reviews
  await Review.create([
    {
      user: customer2._id,
      targetType: 'room',
      room: rooms[0]._id,
      rating: 4.5,
      title: 'Peaceful solo stay with attentive service',
      comment: 'Immaculate linens, super quiet courtyard atmosphere, and fast Wi-Fi for remote work.',
    },
    {
      user: customer1._id,
      targetType: 'room',
      room: rooms[2]._id,
      rating: 5,
      title: 'Outstanding skyline view and plush comfort',
      comment: 'The king bed and soaking tub made our weekend stay unforgettable.',
    },
    {
      user: customer3._id,
      targetType: 'room',
      room: rooms[4]._id,
      rating: 5,
      title: 'True five-star hospitality',
      comment: 'From airport pickup to evening turndown service, every detail was thoughtful.',
    },
    {
      user: customer2._id,
      targetType: 'food',
      foodItem: foodItems[0]._id,
      rating: 5,
      title: 'Smoky, rich, and perfectly charred',
      comment: 'The truffle aroma pairs wonderfully with the char-grilled paneer.',
    },
    {
      user: customer1._id,
      targetType: 'food',
      foodItem: foodItems[3]._id,
      rating: 5,
      title: 'Best makhani gravy in the city',
      comment: 'Velvety, balanced sweetness, and generous tandoor-charred chicken.',
    },
  ]);

  console.log('Seed completed successfully!');
  console.log('Demo Accounts (Password: Password@123):');
  console.log('  Admin:              admin@grandhorizon.com');
  console.log('  Restaurant Manager: manager@grandhorizon.com');
  console.log('  Receptionist:       reception@grandhorizon.com');
  console.log('  Kitchen Staff:      kitchen@grandhorizon.com');
  console.log('  Customer:           customer@grandhorizon.com');
};

seedData()
  .then(() => mongoose.connection.close())
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
