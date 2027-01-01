import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowDown,
  BedDouble,
  Building2,
  Clock,
  ExternalLink,
  Landmark,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Plane,
  ShoppingBag,
  TrainFront,
  UtensilsCrossed,
} from 'lucide-react';
import { useLocationPricing } from '../context/LocationContext';
import { MobileInteractiveMap } from './MobileInteractiveMap';

export const LOCATION_DETAILS = {
  mumbai: {
    heading: 'Find Us in Historic Colaba',
    subtitle:
      "Set along Mumbai's Marine Promenade—steps from the Arabian Sea, iconic heritage monuments, and South Mumbai's finest restaurants.",
    badge: 'Prime Coastal Address',
    hotel: {
      name: 'Grand Horizon Hotel — Mumbai',
      floors: 'Floors 2–8 • Suites & Lodging',
      addressLine1: '18 Marine Promenade, Colaba',
      addressLine2: 'Mumbai, Maharashtra 400001, India',
      fullAddress: '18 Marine Promenade, Colaba, Mumbai 400001, India',
      phone: '+91 22 4890 1200',
      email: 'mumbai@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Colaba+Mumbai+400001',
      directionsUrl:
        'https://www.google.com/maps/dir/?api=1&destination=18.921984,72.834654',
      embedUrl:
        'https://maps.google.com/maps?q=Gateway%20of%20India%20Colaba%20Mumbai%20400001&t=&z=15&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl:
        'https://maps.google.com/maps?q=restaurants%20near%20Colaba%20Mumbai%20400001&t=&z=15&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Royal North Indian & Coastal Seafood',
      hours: '12:00 PM – 11:30 PM Daily',
      description:
        'Signature ground-level dining hall situated directly underneath our guest suites with direct elevator access.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      {
        name: 'Leopold Café & Bar',
        category: 'Restaurants',
        distance: '0.5 km',
        travelTime: '6 min walk',
        description: 'Historic Colaba café and brasserie famous for Continental and Indian classics.',
        icon: UtensilsCrossed,
        mapsQuery: 'Leopold Cafe Colaba Mumbai',
      },
      {
        name: 'The Table',
        category: 'Restaurants',
        distance: '0.3 km',
        travelTime: '4 min walk',
        description: 'Farm-to-table global dining room just steps from the hotel entrance.',
        icon: UtensilsCrossed,
        mapsQuery: 'The Table Colaba Mumbai',
      },
      {
        name: 'Bademiya Kababs',
        category: 'Restaurants',
        distance: '0.4 km',
        travelTime: '5 min walk',
        description: 'Beloved late-night Mughlai grill behind the Taj Mahal Palace.',
        icon: UtensilsCrossed,
        mapsQuery: 'Bademiya Colaba Mumbai',
      },
      {
        name: 'Gateway of India',
        category: 'Landmarks',
        distance: '0.4 km',
        travelTime: '5 min walk',
        description: 'Iconic waterfront arch monument overlooking the Arabian Sea.',
        icon: Landmark,
        mapsQuery: 'Gateway of India Mumbai',
      },
      {
        name: 'Colaba Causeway Market',
        category: 'Shopping',
        distance: '0.6 km',
        travelTime: '8 min walk',
        description: 'Vibrant boulevard for boutiques, antiques, jewelry, and cafés.',
        icon: ShoppingBag,
        mapsQuery: 'Colaba Causeway Mumbai',
      },
      {
        name: 'Kala Ghoda Art District',
        category: 'Culture',
        distance: '1.4 km',
        travelTime: '6 min drive',
        description: 'Heritage galleries, craft boutiques, and design studios.',
        icon: Building2,
        mapsQuery: 'Kala Ghoda Mumbai',
      },
      {
        name: 'Churchgate Railway Station',
        category: 'Transit',
        distance: '2.3 km',
        travelTime: '10 min drive',
        description: 'Western Line terminal connecting effortlessly across Mumbai.',
        icon: TrainFront,
        mapsQuery: 'Churchgate Railway Station Mumbai',
      },
      {
        name: 'Mumbai International Airport (BOM)',
        category: 'Transit',
        distance: '24 km',
        travelTime: '~55 min drive',
        description: 'Direct airport pickup & chauffeur drop available via concierge.',
        icon: Plane,
        mapsQuery: 'Chhatrapati Shivaji Maharaj International Airport Mumbai',
      },
    ],
  },
  bengaluru: {
    heading: 'Find Us in Vibrant Indiranagar',
    subtitle:
      "Nestled near 100 Feet Road in East Bengaluru—surrounded by craft cafés, acclaimed restaurants, metro connectivity, and leafy boulevards.",
    badge: 'Premier Garden City Address',
    hotel: {
      name: 'Grand Horizon Hotel — Bengaluru',
      floors: 'Floors 2–6 • Boutique Suites',
      addressLine1: '77, 12th Main Road, Indiranagar',
      addressLine2: 'Bengaluru, Karnataka 560038, India',
      fullAddress: '77, 12th Main Road, Indiranagar, Bengaluru 560038, India',
      phone: '+91 80 4620 3400',
      email: 'bengaluru@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=12th+Main+Indiranagar+Bengaluru',
      directionsUrl:
        'https://www.google.com/maps/dir/?api=1&destination=12.971891,77.641154',
      embedUrl:
        'https://maps.google.com/maps?q=12th%20Main%20Road%20Indiranagar%20Bengaluru&t=&z=15&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl:
        'https://maps.google.com/maps?q=restaurants%20near%2012th%20Main%20Indiranagar%20Bengaluru&t=&z=15&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'Lotus Pavilion',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Pan-Asian & Artisanal Dim Sum',
      hours: '12:30 PM – 11:00 PM Daily',
      description:
        'Garden-level restaurant positioned directly underneath our Bengaluru suites with courtyard seating.',
      slug: 'lotus-pavilion',
    },
    nearbyPlaces: [
      {
        name: 'Toit Brewpub',
        category: 'Restaurants',
        distance: '0.4 km',
        travelTime: '5 min walk',
        description: 'Iconic Indiranagar craft gastropub serving wood-fired pizzas and small plates.',
        icon: UtensilsCrossed,
        mapsQuery: 'Toit Brewpub Indiranagar Bengaluru',
      },
      {
        name: 'Rameshwaram Café',
        category: 'Restaurants',
        distance: '0.5 km',
        travelTime: '6 min walk',
        description: 'Celebrated South Indian tiffin spot for crispy ghee roast dosas and filter coffee.',
        icon: UtensilsCrossed,
        mapsQuery: 'Rameshwaram Cafe Indiranagar Bengaluru',
      },
      {
        name: 'Burma Burma',
        category: 'Restaurants',
        distance: '0.3 km',
        travelTime: '4 min walk',
        description: 'Acclaimed vegetarian Burmese dining room and tea house right around the corner.',
        icon: UtensilsCrossed,
        mapsQuery: 'Burma Burma Indiranagar Bengaluru',
      },
      {
        name: '100 Feet Road Shopping Mile',
        category: 'Shopping',
        distance: '0.2 km',
        travelTime: '3 min walk',
        description: 'Flagship fashion labels, bookstores, and home design studios.',
        icon: ShoppingBag,
        mapsQuery: '100 Feet Road Indiranagar Bengaluru',
      },
      {
        name: 'Ulsoor Lake Promenade',
        category: 'Landmarks',
        distance: '2.8 km',
        travelTime: '10 min drive',
        description: 'Tranquil city lake ideal for morning walks and boating.',
        icon: Landmark,
        mapsQuery: 'Ulsoor Lake Bengaluru',
      },
      {
        name: 'Indiranagar Metro Station',
        category: 'Transit',
        distance: '0.7 km',
        travelTime: '8 min walk',
        description: 'Purple Line station connecting straight to MG Road and central Bengaluru.',
        icon: TrainFront,
        mapsQuery: 'Indiranagar Metro Station Bengaluru',
      },
      {
        name: 'Kempegowda Intl. Airport (BLR)',
        category: 'Transit',
        distance: '36 km',
        travelTime: '~60 min drive',
        description: '24/7 chauffeur pickup & drop arranged through our concierge desk.',
        icon: Plane,
        mapsQuery: 'Kempegowda International Airport Bengaluru',
      },
    ],
  },
  goa: {
    heading: 'Find Us on Candolim Beach',
    subtitle:
      "Minutes from golden Arabian Sea sands in North Goa—with beachside seafood grills, sunset cafés, and coastal heritage forts close by.",
    badge: 'Beachfront Resort Address',
    hotel: {
      name: 'Grand Horizon Hotel — Goa',
      floors: 'Floors 2–4 • Sea-View Suites',
      addressLine1: '14 Beach Road, Candolim',
      addressLine2: 'North Goa, Goa 403515, India',
      fullAddress: '14 Beach Road, Candolim, North Goa, Goa 403515, India',
      phone: '+91 832 671 2900',
      email: 'goa@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 11:00 AM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Candolim+Beach+Road+Goa',
      directionsUrl:
        'https://www.google.com/maps/dir/?api=1&destination=15.518061,73.762962',
      embedUrl:
        'https://maps.google.com/maps?q=Candolim%20Beach%20North%20Goa&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl:
        'https://maps.google.com/maps?q=restaurants%20near%20Candolim%20Beach%20Goa&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'Azure Rooftop Grill',
      floor: 'Ground Terrace • Directly Below Hotel',
      cuisine: 'Coastal Seafood & Charcoal Grill',
      hours: '12:00 PM – 11:30 PM Daily',
      description:
        'Fresh Goan catch and coastal grills located directly beneath our beachfront suites.',
      slug: 'azure-rooftop-grill',
    },
    nearbyPlaces: [
      {
        name: "Fisherman's Cove",
        category: 'Restaurants',
        distance: '0.4 km',
        travelTime: '5 min walk',
        description: 'Classic Goan seafood shack and restaurant serving fresh masala fry and curries.',
        icon: UtensilsCrossed,
        mapsQuery: 'Fishermans Cove Candolim Goa',
      },
      {
        name: 'De Candolim Deck',
        category: 'Restaurants',
        distance: '0.3 km',
        travelTime: '4 min walk',
        description: 'Relaxed open-air dining with coastal plates and evening live music.',
        icon: UtensilsCrossed,
        mapsQuery: 'De Candolim Deck Goa',
      },
      {
        name: 'Larder & Folk',
        category: 'Restaurants',
        distance: '0.9 km',
        travelTime: '4 min drive',
        description: 'Artisanal café & bistro known for sourdough brunch and specialty coffee.',
        icon: UtensilsCrossed,
        mapsQuery: 'Candolim Cafe Bistro Goa',
      },
      {
        name: 'Candolim Beach',
        category: 'Landmarks',
        distance: '0.2 km',
        travelTime: '3 min walk',
        description: 'Calm, golden stretch of North Goa shoreline right by the property.',
        icon: Landmark,
        mapsQuery: 'Candolim Beach Goa',
      },
      {
        name: 'Fort Aguada',
        category: 'Culture',
        distance: '3.2 km',
        travelTime: '10 min drive',
        description: '17th-century Portuguese sea fort and lighthouse with panoramic ocean views.',
        icon: Building2,
        mapsQuery: 'Fort Aguada Goa',
      },
      {
        name: 'Mopa / Dabolim Airport',
        category: 'Transit',
        distance: '32 km',
        travelTime: '~50 min drive',
        description: 'Private AC transfers available from both Goa airports on request.',
        icon: Plane,
        mapsQuery: 'Manohar International Airport Mopa Goa',
      },
    ],
  },
  delhi: {
    heading: 'Find Us in Diplomatic Chanakyapuri',
    subtitle:
      "Located in New Delhi's leafy embassy enclave—minutes from India Gate, Khan Market's acclaimed dining scene, and cultural landmarks.",
    badge: 'Capital Heritage Address',
    hotel: {
      name: 'Grand Horizon Hotel — New Delhi',
      floors: 'Floors 2–7 • Diplomatic Suites',
      addressLine1: '29 Sardar Patel Marg, Chanakyapuri',
      addressLine2: 'New Delhi 110021, India',
      fullAddress: '29 Sardar Patel Marg, Chanakyapuri, New Delhi 110021, India',
      phone: '+91 11 4950 7800',
      email: 'delhi@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Chanakyapuri+New+Delhi+110021',
      directionsUrl:
        'https://www.google.com/maps/dir/?api=1&destination=28.597926,77.185549',
      embedUrl:
        'https://maps.google.com/maps?q=Chanakyapuri%20New%20Delhi%20110021&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl:
        'https://maps.google.com/maps?q=restaurants%20near%20Khan%20Market%20Chanakyapuri%20New%20Delhi&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Old Delhi Mughlai & Tandoor',
      hours: '12:00 PM – 11:00 PM Daily',
      description:
        'Grand dining room right beneath the hotel suites serving velvety butter chicken and Awadhi kebabs.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      {
        name: 'Bukhara',
        category: 'Restaurants',
        distance: '1.1 km',
        travelTime: '5 min drive',
        description: 'World-famous North-West Frontier tandoor kitchen in the diplomatic enclave.',
        icon: UtensilsCrossed,
        mapsQuery: 'Bukhara Restaurant Chanakyapuri New Delhi',
      },
      {
        name: 'Khan Market Dining District',
        category: 'Restaurants',
        distance: '4.2 km',
        travelTime: '12 min drive',
        description: 'Tree-lined upscale lane packed with top cafés, bakeries, and bistros.',
        icon: UtensilsCrossed,
        mapsQuery: 'Khan Market Restaurants New Delhi',
      },
      {
        name: 'Diggin Café',
        category: 'Restaurants',
        distance: '1.4 km',
        travelTime: '6 min drive',
        description: 'Charming garden café opposite Gargi College known for Italian comfort plates.',
        icon: UtensilsCrossed,
        mapsQuery: 'Diggin Cafe Chanakyapuri New Delhi',
      },
      {
        name: 'India Gate & Kartavya Path',
        category: 'Landmarks',
        distance: '4.8 km',
        travelTime: '14 min drive',
        description: 'National war memorial and ceremonial boulevard in the heart of New Delhi.',
        icon: Landmark,
        mapsQuery: 'India Gate New Delhi',
      },
      {
        name: 'National Rail Museum',
        category: 'Culture',
        distance: '1.5 km',
        travelTime: '6 min drive',
        description: 'Open-air museum celebrating royal carriages and Indian rail heritage.',
        icon: Building2,
        mapsQuery: 'National Rail Museum Chanakyapuri New Delhi',
      },
      {
        name: 'Indira Gandhi Intl. Airport (DEL)',
        category: 'Transit',
        distance: '13 km',
        travelTime: '~25 min drive',
        description: 'Express airport transfer service arranged 24/7 by our front desk.',
        icon: Plane,
        mapsQuery: 'Indira Gandhi International Airport New Delhi',
      },
    ],
  },
  jaipur: {
    heading: 'Find Us in Royal Civil Lines',
    subtitle:
      "Set in Jaipur's serene heritage quarter—a short drive from royal palaces, bustling bazaars, and authentic Rajasthani dining courtyards.",
    badge: 'Pink City Heritage Address',
    hotel: {
      name: 'Grand Horizon Hotel — Jaipur',
      floors: 'Floors 2–4 • Heritage Haveli Suites',
      addressLine1: '11 Ajmer Road, Civil Lines',
      addressLine2: 'Jaipur, Rajasthan 302006, India',
      fullAddress: '11 Ajmer Road, Civil Lines, Jaipur 302006, India',
      phone: '+91 141 408 5500',
      email: 'jaipur@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Civil+Lines+Jaipur+302006',
      directionsUrl:
        'https://www.google.com/maps/dir/?api=1&destination=26.906218,75.781967',
      embedUrl:
        'https://maps.google.com/maps?q=Civil%20Lines%20Jaipur%20302006&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl:
        'https://maps.google.com/maps?q=restaurants%20near%20Civil%20Lines%20C%20Scheme%20Jaipur&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'La Terrazza Bistro',
      floor: 'Ground Courtyard • Directly Below Hotel',
      cuisine: 'Rajasthani Heritage & Wood-Fired Bistro',
      hours: '11:30 AM – 11:00 PM Daily',
      description:
        'Breezy sandstone dining hall positioned directly below our Jaipur haveli suites.',
      slug: 'la-terrazza-bistro',
    },
    nearbyPlaces: [
      {
        name: 'Suvarna Mahal',
        category: 'Restaurants',
        distance: '2.1 km',
        travelTime: '8 min drive',
        description: 'Regal dining hall serving traditional royal Rajasthani thalis.',
        icon: UtensilsCrossed,
        mapsQuery: 'Suvarna Mahal Rambagh Palace Jaipur',
      },
      {
        name: 'Tapri Central',
        category: 'Restaurants',
        distance: '2.6 km',
        travelTime: '9 min drive',
        description: 'Beloved rooftop chai café overlooking Central Park in C-Scheme.',
        icon: UtensilsCrossed,
        mapsQuery: 'Tapri Central C Scheme Jaipur',
      },
      {
        name: 'Cinnamon',
        category: 'Restaurants',
        distance: '1.8 km',
        travelTime: '7 min drive',
        description: 'Fine Indian dining showcasing timeless royal recipes of Rajasthan.',
        icon: UtensilsCrossed,
        mapsQuery: 'Cinnamon Restaurant Jaipur',
      },
      {
        name: 'Hawa Mahal',
        category: 'Landmarks',
        distance: '5.1 km',
        travelTime: '18 min drive',
        description: 'Iconic five-story pink sandstone palace of winds in the old city.',
        icon: Landmark,
        mapsQuery: 'Hawa Mahal Jaipur',
      },
      {
        name: 'Johari Bazaar',
        category: 'Shopping',
        distance: '4.9 km',
        travelTime: '17 min drive',
        description: 'Historic gemstone, jewelry, and block-print textile market.',
        icon: ShoppingBag,
        mapsQuery: 'Johari Bazaar Jaipur',
      },
      {
        name: 'Jaipur Railway Junction',
        category: 'Transit',
        distance: '1.9 km',
        travelTime: '7 min drive',
        description: 'Main rail hub connecting directly to Delhi, Mumbai, and Udaipur.',
        icon: TrainFront,
        mapsQuery: 'Jaipur Railway Junction',
      },
      {
        name: 'Jaipur International Airport (JAI)',
        category: 'Transit',
        distance: '11 km',
        travelTime: '~25 min drive',
        description: 'Airport chauffeur transfers available via our reception desk.',
        icon: Plane,
        mapsQuery: 'Jaipur International Airport',
      },
    ],
  },
  pune: {
    heading: 'Find Us in Leafy Koregaon Park',
    subtitle:
      "Located in Pune's upscale green quarter—steps from artisanal cafés, global kitchens, and serene heritage estates.",
    badge: 'Garden Quarter Address',
    hotel: {
      name: 'Grand Horizon Hotel — Pune',
      floors: 'Floors 2–6 • Luxury Suites',
      addressLine1: '19 North Main Road, Koregaon Park',
      addressLine2: 'Pune, Maharashtra 411001, India',
      fullAddress: '19 North Main Road, Koregaon Park, Pune 411001, India',
      phone: '+91 20 6640 2100',
      email: 'pune@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Koregaon+Park+Pune',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=18.5362,73.8939',
      embedUrl: 'https://maps.google.com/maps?q=Koregaon%20Park%20Pune&t=&z=15&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Koregaon%20Park%20Pune&t=&z=15&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'La Terrazza Bistro',
      floor: 'Ground Courtyard • Directly Below Hotel',
      cuisine: 'Artisanal Italian & Global Bistro',
      hours: '11:30 AM – 11:30 PM Daily',
      description: 'Alfresco courtyard dining situated directly underneath our Koregaon Park suites.',
      slug: 'la-terrazza-bistro',
    },
    nearbyPlaces: [
      { name: 'Malaka Spice', category: 'Restaurants', distance: '0.3 km', travelTime: '4 min walk', description: 'Acclaimed Southeast Asian dining room in the heart of Koregaon Park.', icon: UtensilsCrossed, mapsQuery: 'Malaka Spice Koregaon Park Pune' },
      { name: 'German Bakery', category: 'Restaurants', distance: '0.4 km', travelTime: '5 min walk', description: 'Iconic café known for artisanal bakes, brunch, and fresh coffee.', icon: UtensilsCrossed, mapsQuery: 'German Bakery Koregaon Park Pune' },
      { name: 'Aga Khan Palace', category: 'Landmarks', distance: '2.8 km', travelTime: '10 min drive', description: 'Historic landmark surrounded by expansive landscaped gardens.', icon: Landmark, mapsQuery: 'Aga Khan Palace Pune' },
      { name: 'Pune Airport (PNQ)', category: 'Transit', distance: '6.5 km', travelTime: '~20 min drive', description: 'Quick pickup and drop service via our concierge desk.', icon: Plane, mapsQuery: 'Pune International Airport' },
    ],
  },
  ahmedabad: {
    heading: 'Find Us in Navrangpura',
    subtitle: 'Set near CG Road & SG Highway in Ahmedabad—close to heritage pols, riverfront promenades, and Gujarati fine dining.',
    badge: 'Heritage Business Address',
    hotel: {
      name: 'Grand Horizon Hotel — Ahmedabad',
      floors: 'Floors 2–7 • Executive Suites',
      addressLine1: '42 CG Road, Navrangpura',
      addressLine2: 'Ahmedabad, Gujarat 380009, India',
      fullAddress: '42 CG Road, Navrangpura, Ahmedabad 380009, India',
      phone: '+91 79 4010 3300',
      email: 'ahmedabad@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Navrangpura+Ahmedabad',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=23.0365,72.5611',
      embedUrl: 'https://maps.google.com/maps?q=Navrangpura%20Ahmedabad&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Navrangpura%20Ahmedabad&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Royal Gujarati & North Indian',
      hours: '12:00 PM – 11:00 PM Daily',
      description: 'Pure-comfort vegetarian & royal dining located directly underneath our guest rooms.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      { name: 'Agashiye', category: 'Restaurants', distance: '3.2 km', travelTime: '12 min drive', description: 'Terrace dining celebrated for traditional Gujarati thalis.', icon: UtensilsCrossed, mapsQuery: 'Agashiye Restaurant Ahmedabad' },
      { name: 'Gordhan Thal', category: 'Restaurants', distance: '2.1 km', travelTime: '8 min drive', description: 'Beloved festive thali house right off SG Highway.', icon: UtensilsCrossed, mapsQuery: 'Gordhan Thal Ahmedabad' },
      { name: 'Sabarmati Riverfront', category: 'Landmarks', distance: '2.4 km', travelTime: '9 min drive', description: 'Scenic waterfront walkway ideal for sunrise and evening strolls.', icon: Landmark, mapsQuery: 'Sabarmati Riverfront Ahmedabad' },
      { name: 'Sardar Vallabhbhai Patel Airport (AMD)', category: 'Transit', distance: '10 km', travelTime: '~25 min drive', description: 'Chauffeur transfers available 24/7 from the desk.', icon: Plane, mapsQuery: 'Ahmedabad Airport' },
    ],
  },
  udaipur: {
    heading: 'Find Us by Lake Pichola',
    subtitle: 'Overlooking shimmering waters and royal palaces in the City of Lakes—steps from lakeside rooftops and heritage walks.',
    badge: 'Lakefront Palace Address',
    hotel: {
      name: 'Grand Horizon Hotel — Udaipur',
      floors: 'Floors 2–4 • Lake-View Suites',
      addressLine1: '7 Lal Ghat Road, Lake Pichola',
      addressLine2: 'Udaipur, Rajasthan 313001, India',
      fullAddress: '7 Lal Ghat Road, Lake Pichola, Udaipur 313001, India',
      phone: '+91 294 252 4400',
      email: 'udaipur@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 11:00 AM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Lake+Pichola+Udaipur',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=24.5764,73.6808',
      embedUrl: 'https://maps.google.com/maps?q=Lake%20Pichola%20Udaipur&t=&z=15&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Lake%20Pichola%20Udaipur&t=&z=15&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'Azure Rooftop Grill',
      floor: 'Ground Courtyard • Directly Below Hotel',
      cuisine: 'Mewari Royal & Charcoal Grill',
      hours: '12:00 PM – 11:00 PM Daily',
      description: 'Lake-breeze dining terrace tucked directly below our Udaipur palace suites.',
      slug: 'azure-rooftop-grill',
    },
    nearbyPlaces: [
      { name: 'Ambrai Restaurant', category: 'Restaurants', distance: '0.5 km', travelTime: '6 min walk', description: 'Iconic lakeside restaurant gazing directly at City Palace.', icon: UtensilsCrossed, mapsQuery: 'Ambrai Restaurant Udaipur' },
      { name: 'Upre by 1559 AD', category: 'Restaurants', distance: '0.6 km', travelTime: '7 min walk', description: 'Open-air terrace serving contemporary Mewari cuisine.', icon: UtensilsCrossed, mapsQuery: 'Upre by 1559 AD Udaipur' },
      { name: 'City Palace Udaipur', category: 'Landmarks', distance: '0.7 km', travelTime: '8 min walk', description: 'Grand marble-and-granite palace overlooking Lake Pichola.', icon: Landmark, mapsQuery: 'City Palace Udaipur' },
      { name: 'Maharana Pratap Airport (UDR)', category: 'Transit', distance: '22 km', travelTime: '~40 min drive', description: 'Private lakefront pickups arranged on request.', icon: Plane, mapsQuery: 'Udaipur Airport' },
    ],
  },
  agra: {
    heading: 'Find Us near Taj East Gate',
    subtitle: 'Minutes from the Taj Mahal—blending Mughal-inspired warmth with celebrated Awadhi and North Indian kitchens.',
    badge: 'Monument Quarter Address',
    hotel: {
      name: 'Grand Horizon Hotel — Agra',
      floors: 'Floors 2–5 • Taj-View Suites',
      addressLine1: '15 Fatehabad Road, Taj East Gate',
      addressLine2: 'Agra, Uttar Pradesh 282001, India',
      fullAddress: '15 Fatehabad Road, Taj East Gate, Agra 282001, India',
      phone: '+91 562 405 1800',
      email: 'agra@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Taj+East+Gate+Road+Agra',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=27.1682,78.0513',
      embedUrl: 'https://maps.google.com/maps?q=Taj%20East%20Gate%20Road%20Agra&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Taj%20East%20Gate%20Agra&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Mughlai & Royal Tandoor',
      hours: '12:00 PM – 11:00 PM Daily',
      description: 'Heritage Mughlai kitchen situated directly below our Taj-facing guest suites.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      { name: 'Pinch of Spice', category: 'Restaurants', distance: '1.8 km', travelTime: '6 min drive', description: 'Acclaimed fine-dining destination for Mughlai curries and kebabs.', icon: UtensilsCrossed, mapsQuery: 'Pinch of Spice Fatehabad Road Agra' },
      { name: 'Esphahan', category: 'Restaurants', distance: '0.8 km', travelTime: '4 min drive', description: 'Intimate candlelit North Indian dining near the East Gate.', icon: UtensilsCrossed, mapsQuery: 'Esphahan Restaurant Agra' },
      { name: 'Taj Mahal', category: 'Landmarks', distance: '1.5 km', travelTime: '6 min drive', description: 'UNESCO World Heritage marble monument, best visited at sunrise.', icon: Landmark, mapsQuery: 'Taj Mahal Agra' },
      { name: 'Agra Cantt Railway Station', category: 'Transit', distance: '5.5 km', travelTime: '~15 min drive', description: 'Fast train hub linking Agra directly to Delhi and Jaipur.', icon: TrainFront, mapsQuery: 'Agra Cantt Railway Station' },
    ],
  },
  chandigarh: {
    heading: 'Find Us in Sector 17 Plaza',
    subtitle: "In the crisp heart of India's best-planned city—steps from tree-lined boulevards, shopping plazas, and lively Punjabi eateries.",
    badge: 'City Beautiful Address',
    hotel: {
      name: 'Grand Horizon Hotel — Chandigarh',
      floors: 'Floors 2–6 • Modernist Suites',
      addressLine1: '108 Jan Marg, Sector 17',
      addressLine2: 'Chandigarh 160017, India',
      fullAddress: '108 Jan Marg, Sector 17, Chandigarh 160017, India',
      phone: '+91 172 465 2200',
      email: 'chandigarh@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Sector+17+Chandigarh',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=30.7398,76.7827',
      embedUrl: 'https://maps.google.com/maps?q=Sector%2017%20Chandigarh&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Sector%2017%20Chandigarh&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Punjabi Grill & Continental',
      hours: '12:00 PM – 11:00 PM Daily',
      description: 'Warm brick dining room located right below our Sector 17 guest rooms.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      { name: 'Pal Dhaba', category: 'Restaurants', distance: '2.9 km', travelTime: '9 min drive', description: 'Legendary Chandigarh spot for authentic butter chicken and dal makhani.', icon: UtensilsCrossed, mapsQuery: 'Pal Dhaba Sector 28 Chandigarh' },
      { name: 'Backpacker’s Café', category: 'Restaurants', distance: '1.7 km', travelTime: '6 min drive', description: 'All-day café celebrated for hearty brunch and artisanal coffee.', icon: UtensilsCrossed, mapsQuery: 'Backpackers Cafe Sector 9 Chandigarh' },
      { name: 'Sukhna Lake', category: 'Landmarks', distance: '3.6 km', travelTime: '11 min drive', description: 'Serene Himalayan-foothill lake ideal for morning walks.', icon: Landmark, mapsQuery: 'Sukhna Lake Chandigarh' },
      { name: 'Chandigarh Airport (IXC)', category: 'Transit', distance: '13 km', travelTime: '~25 min drive', description: 'Direct airport taxi and concierge transfers available.', icon: Plane, mapsQuery: 'Chandigarh International Airport' },
    ],
  },
  shimla: {
    heading: 'Find Us on The Mall Road',
    subtitle: 'Perched among deodar pines with sweeping Himalayan views—steps from colonial cafés, bakeries, and heritage ridges.',
    badge: 'Hill Station Address',
    hotel: {
      name: 'Grand Horizon Hotel — Shimla',
      floors: 'Floors 2–4 • Valley-View Chalets',
      addressLine1: '5 Ridge View, The Mall Road',
      addressLine2: 'Shimla, Himachal Pradesh 171001, India',
      fullAddress: '5 Ridge View, The Mall Road, Shimla 171001, India',
      phone: '+91 177 265 4100',
      email: 'shimla@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 11:00 AM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=The+Mall+Road+Shimla',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=31.1048,77.1734',
      embedUrl: 'https://maps.google.com/maps?q=The%20Mall%20Road%20Shimla&t=&z=15&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Mall%20Road%20Shimla&t=&z=15&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'La Terrazza Bistro',
      floor: 'Ground Hearth • Directly Below Hotel',
      cuisine: 'Himachali Comfort & Wood-Fired Bistro',
      hours: '11:30 AM – 10:30 PM Daily',
      description: 'Fireplace dining lounge positioned directly beneath our mountain suites.',
      slug: 'la-terrazza-bistro',
    },
    nearbyPlaces: [
      { name: 'Café Simla Times', category: 'Restaurants', distance: '0.4 km', travelTime: '5 min walk', description: 'Heritage hillside café with wood-fired pizza and valley views.', icon: UtensilsCrossed, mapsQuery: 'Cafe Simla Times Mall Road Shimla' },
      { name: 'Eighteen71 Cookhouse', category: 'Restaurants', distance: '0.3 km', travelTime: '4 min walk', description: 'Fine Himachali and North Indian kitchen on the promenade.', icon: UtensilsCrossed, mapsQuery: 'Eighteen71 Cookhouse Shimla' },
      { name: 'The Ridge & Christ Church', category: 'Landmarks', distance: '0.5 km', travelTime: '6 min walk', description: 'Iconic open square crowned by Shimla’s neo-Gothic church.', icon: Landmark, mapsQuery: 'The Ridge Shimla' },
      { name: 'Shimla Railway Station', category: 'Transit', distance: '2.1 km', travelTime: '10 min drive', description: 'Terminal of the UNESCO Kalka–Shimla heritage toy train.', icon: TrainFront, mapsQuery: 'Shimla Railway Station' },
    ],
  },
  srinagar: {
    heading: 'Find Us beside Dal Lake',
    subtitle: 'Along Boulevard Road facing snow-dusted Zabarwan peaks—surrounded by houseboats, Mughal gardens, and Kashmiri wazwan dining.',
    badge: 'Dal Lake Waterfront Address',
    hotel: {
      name: 'Grand Horizon Hotel — Srinagar',
      floors: 'Floors 2–4 • Lake & Mountain Suites',
      addressLine1: '24 Boulevard Road, Dal Lake',
      addressLine2: 'Srinagar, Jammu & Kashmir 190001, India',
      fullAddress: '24 Boulevard Road, Dal Lake, Srinagar 190001, India',
      phone: '+91 194 247 5200',
      email: 'srinagar@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 11:00 AM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Boulevard+Road+Dal+Lake+Srinagar',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=34.0837,74.8473',
      embedUrl: 'https://maps.google.com/maps?q=Boulevard%20Road%20Dal%20Lake%20Srinagar&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Dal%20Lake%20Srinagar&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Authentic Kashmiri Wazwan & Kahwa',
      hours: '12:00 PM – 10:30 PM Daily',
      description: 'Cedar-wood dining room located directly below our Dal Lake suites.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      { name: 'Ahdoos Restaurant', category: 'Restaurants', distance: '2.8 km', travelTime: '10 min drive', description: 'Century-old Srinagar institution famed for Kashmiri wazwan feasts.', icon: UtensilsCrossed, mapsQuery: 'Ahdoos Restaurant Srinagar' },
      { name: 'Shamyana Lodge', category: 'Restaurants', distance: '0.6 km', travelTime: '7 min walk', description: 'Beloved lakeside eatery for rogan josh, tandoor, and warm kahwa.', icon: UtensilsCrossed, mapsQuery: 'Shamyana Restaurant Boulevard Road Srinagar' },
      { name: 'Dal Lake Shikara Ghats', category: 'Landmarks', distance: '0.1 km', travelTime: '2 min walk', description: 'Peaceful wooden boat rides across floating lotus gardens.', icon: Landmark, mapsQuery: 'Dal Lake Srinagar' },
      { name: 'Srinagar Airport (SXR)', category: 'Transit', distance: '14 km', travelTime: '~30 min drive', description: 'Private airport transfers coordinated by our concierge.', icon: Plane, mapsQuery: 'Sheikh ul-Alam International Airport Srinagar' },
    ],
  },
  varanasi: {
    heading: 'Find Us at Assi Ghat',
    subtitle: 'Set quietly along the sacred Ganges riverfront—steps from sunrise aarti ceremonies, silk lanes, and riverside cafés.',
    badge: 'Riverfront Heritage Address',
    hotel: {
      name: 'Grand Horizon Hotel — Varanasi',
      floors: 'Floors 2–4 • Riverfront Suites',
      addressLine1: '12 Assi Ghat Road, Shivala',
      addressLine2: 'Varanasi, Uttar Pradesh 221005, India',
      fullAddress: '12 Assi Ghat Road, Shivala, Varanasi 221005, India',
      phone: '+91 542 231 6100',
      email: 'varanasi@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 11:00 AM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Assi+Ghat+Varanasi',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=25.2896,83.0067',
      embedUrl: 'https://maps.google.com/maps?q=Assi%20Ghat%20Varanasi&t=&z=15&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Assi%20Ghat%20Varanasi&t=&z=15&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Courtyard • Directly Below Hotel',
      cuisine: 'Banarasi Sattvic & North Indian',
      hours: '11:30 AM – 10:30 PM Daily',
      description: 'Tranquil courtyard dining directly below our Assi Ghat guest rooms.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      { name: 'Pizzeria Vaatika Café', category: 'Restaurants', distance: '0.2 km', travelTime: '3 min walk', description: 'Ganges-facing garden café loved for wood-fired pizzas and apple pie.', icon: UtensilsCrossed, mapsQuery: 'Pizzeria Vaatika Cafe Assi Ghat Varanasi' },
      { name: 'Kashi Chat Bhandar', category: 'Restaurants', distance: '3.2 km', travelTime: '12 min drive', description: 'Historic spot for Banarasi tamatar chaat and sweet lassi.', icon: UtensilsCrossed, mapsQuery: 'Kashi Chat Bhandar Varanasi' },
      { name: 'Assi Ghat & Ganga Aarti', category: 'Landmarks', distance: '0.2 km', travelTime: '3 min walk', description: 'Serene morning and evening river rituals along the steps.', icon: Landmark, mapsQuery: 'Assi Ghat Varanasi' },
      { name: 'Lal Bahadur Shastri Airport (VNS)', category: 'Transit', distance: '26 km', travelTime: '~50 min drive', description: 'Chauffeur pickups available anytime via our desk.', icon: Plane, mapsQuery: 'Varanasi Airport' },
    ],
  },
  chennai: {
    heading: 'Find Us in Cultural Mylapore',
    subtitle: 'Minutes from Marina Beach and ancient temples—offering coastal Tamil hospitality and famed filter-coffee dining.',
    badge: 'Coromandel Coast Address',
    hotel: {
      name: 'Grand Horizon Hotel — Chennai',
      floors: 'Floors 2–7 • Sea-Breeze Suites',
      addressLine1: '64 Santhome High Road, Mylapore',
      addressLine2: 'Chennai, Tamil Nadu 600004, India',
      fullAddress: '64 Santhome High Road, Mylapore, Chennai 600004, India',
      phone: '+91 44 4290 1500',
      email: 'chennai@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Mylapore+Chennai',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=13.0339,80.2698',
      embedUrl: 'https://maps.google.com/maps?q=Mylapore%20Chennai&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Mylapore%20Chennai&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'Azure Rooftop Grill',
      floor: 'Ground Veranda • Directly Below Hotel',
      cuisine: 'Chettinad & Coastal Seafood',
      hours: '12:00 PM – 11:00 PM Daily',
      description: 'Breezy ground-floor dining hall right below our Chennai suites.',
      slug: 'azure-rooftop-grill',
    },
    nearbyPlaces: [
      { name: 'Murugan Idli Shop', category: 'Restaurants', distance: '0.8 km', travelTime: '5 min drive', description: 'Classic South Indian tiffin, fluffy idlis, and podi dosa.', icon: UtensilsCrossed, mapsQuery: 'Murugan Idli Shop Mylapore Chennai' },
      { name: 'Dakshin', category: 'Restaurants', distance: '2.1 km', travelTime: '8 min drive', description: 'Celebrated fine dining showcasing five South Indian culinary traditions.', icon: UtensilsCrossed, mapsQuery: 'Dakshin Restaurant Chennai' },
      { name: 'Marina Beach & Kapaleeshwarar Temple', category: 'Landmarks', distance: '1.2 km', travelTime: '5 min drive', description: 'Iconic Coromandel shoreline and Dravidian temple architecture.', icon: Landmark, mapsQuery: 'Kapaleeshwarar Temple Mylapore Chennai' },
      { name: 'Chennai Airport (MAA)', category: 'Transit', distance: '16 km', travelTime: '~35 min drive', description: 'Direct airport pickup arranged via our 24/7 concierge.', icon: Plane, mapsQuery: 'Chennai International Airport' },
    ],
  },
  hyderabad: {
    heading: 'Find Us in Banjara Hills',
    subtitle: 'Set amid rocky hills and upscale avenues—famous for royal Nizami biryani, artisan cafés, and luxury galleries.',
    badge: 'Deccan Luxury Address',
    hotel: {
      name: 'Grand Horizon Hotel — Hyderabad',
      floors: 'Floors 2–8 • Nizami Suites',
      addressLine1: '8-2-293, Road No. 12, Banjara Hills',
      addressLine2: 'Hyderabad, Telangana 500034, India',
      fullAddress: 'Road No. 12, Banjara Hills, Hyderabad 500034, India',
      phone: '+91 40 6720 4800',
      email: 'hyderabad@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Banjara+Hills+Road+12+Hyderabad',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=17.4126,78.4368',
      embedUrl: 'https://maps.google.com/maps?q=Banjara%20Hills%20Road%2012%20Hyderabad&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Banjara%20Hills%20Hyderabad&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Hyderabadi Dum Biryani & Mughlai',
      hours: '12:00 PM – 11:30 PM Daily',
      description: 'Signature biryani & kebab dining hall directly underneath our guest rooms.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      { name: 'Paradise / Jewel of Nizam', category: 'Restaurants', distance: '1.9 km', travelTime: '7 min drive', description: 'Acclaimed Nizami royal kitchens celebrated for saffron dum biryani.', icon: UtensilsCrossed, mapsQuery: 'Jewel of Nizam Hyderabad' },
      { name: 'Roastery Coffee House', category: 'Restaurants', distance: '0.7 km', travelTime: '4 min drive', description: 'Leafy bungalow café known for specialty brews and sourdough plates.', icon: UtensilsCrossed, mapsQuery: 'Roastery Coffee House Banjara Hills Hyderabad' },
      { name: 'Charminar & Old City', category: 'Landmarks', distance: '9 km', travelTime: '25 min drive', description: 'Historic pearl bazaars and iconic four-minaret landmark.', icon: Landmark, mapsQuery: 'Charminar Hyderabad' },
      { name: 'Rajiv Gandhi Intl. Airport (HYD)', category: 'Transit', distance: '31 km', travelTime: '~45 min drive', description: 'Seamless PVNR Expressway transfers via concierge.', icon: Plane, mapsQuery: 'Hyderabad International Airport' },
    ],
  },
  kochi: {
    heading: 'Find Us in Historic Fort Kochi',
    subtitle: 'Right by the Chinese fishing nets and spice warehouses—blending Portuguese heritage with fresh Malabar seafood.',
    badge: 'Backwater Harbour Address',
    hotel: {
      name: 'Grand Horizon Hotel — Kochi',
      floors: 'Floors 2–4 • Harbour Suites',
      addressLine1: '1/340 Princess Street, Fort Kochi',
      addressLine2: 'Kochi, Kerala 682001, India',
      fullAddress: 'Princess Street, Fort Kochi, Kerala 682001, India',
      phone: '+91 484 221 7600',
      email: 'kochi@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 11:00 AM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Fort+Kochi+Kerala',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=9.9658,76.2421',
      embedUrl: 'https://maps.google.com/maps?q=Fort%20Kochi%20Kerala&t=&z=15&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Fort%20Kochi%20Kerala&t=&z=15&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'Azure Rooftop Grill',
      floor: 'Ground Courtyard • Directly Below Hotel',
      cuisine: 'Malabar Coastal & Spice Kitchen',
      hours: '12:00 PM – 10:30 PM Daily',
      description: 'Heritage courtyard kitchen located directly below our Fort Kochi suites.',
      slug: 'azure-rooftop-grill',
    },
    nearbyPlaces: [
      { name: 'Kashi Art Café', category: 'Restaurants', distance: '0.3 km', travelTime: '4 min walk', description: 'Gallery café loved for fresh juices, salads, and homemade cakes.', icon: UtensilsCrossed, mapsQuery: 'Kashi Art Cafe Fort Kochi' },
      { name: 'Oceanos Restaurant', category: 'Restaurants', distance: '0.5 km', travelTime: '6 min walk', description: 'Classic Fort Kochi spot for grilled snapper and Kerala fish curry.', icon: UtensilsCrossed, mapsQuery: 'Oceanos Restaurant Fort Kochi' },
      { name: 'Chinese Fishing Nets', category: 'Landmarks', distance: '0.4 km', travelTime: '5 min walk', description: 'Iconic cantilevered harbour nets silhouetted at sunset.', icon: Landmark, mapsQuery: 'Chinese Fishing Nets Fort Kochi' },
      { name: 'Cochin Intl. Airport (COK)', category: 'Transit', distance: '44 km', travelTime: '~70 min drive', description: 'Chauffeur airport pickups available on request.', icon: Plane, mapsQuery: 'Cochin International Airport' },
    ],
  },
  mysuru: {
    heading: 'Find Us near Mysore Palace',
    subtitle: 'Set in royal heritage surroundings—steps from silk emporiums, sandalwood markets, and classic Karnataka kitchens.',
    badge: 'Royal City Address',
    hotel: {
      name: 'Grand Horizon Hotel — Mysuru',
      floors: 'Floors 2–4 • Palace-Quarter Suites',
      addressLine1: '52 Sayyaji Rao Road, Devaraja Mohalla',
      addressLine2: 'Mysuru, Karnataka 570001, India',
      fullAddress: '52 Sayyaji Rao Road, Mysuru 570001, India',
      phone: '+91 821 244 8200',
      email: 'mysuru@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Mysore+Palace+Mysuru',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=12.3052,76.6552',
      embedUrl: 'https://maps.google.com/maps?q=Mysore%20Palace%20Mysuru&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Mysore%20Palace%20Mysuru&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'Lotus Pavilion',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Karnataka Heritage & Pan-Asian',
      hours: '12:00 PM – 10:30 PM Daily',
      description: 'Garden-facing dining hall situated directly underneath our Mysuru suites.',
      slug: 'lotus-pavilion',
    },
    nearbyPlaces: [
      { name: 'Mylari Dosa', category: 'Restaurants', distance: '1.8 km', travelTime: '7 min drive', description: 'Legendary Mysuru diner famed for melt-in-the-mouth butter dosas.', icon: UtensilsCrossed, mapsQuery: 'Mylari Dosa Mysuru' },
      { name: 'The Old House', category: 'Restaurants', distance: '1.5 km', travelTime: '6 min drive', description: 'Charming courtyard Italian café and artisan bakery.', icon: UtensilsCrossed, mapsQuery: 'The Old House Mysuru' },
      { name: 'Mysore Palace', category: 'Landmarks', distance: '0.6 km', travelTime: '7 min walk', description: 'Illuminated royal residence of the Wadiyar dynasty.', icon: Landmark, mapsQuery: 'Mysore Palace' },
      { name: 'Mysuru Junction Station', category: 'Transit', distance: '2.1 km', travelTime: '8 min drive', description: 'Direct Vande Bharat & express trains from Bengaluru.', icon: TrainFront, mapsQuery: 'Mysuru Junction Railway Station' },
    ],
  },
  kolkata: {
    heading: 'Find Us on Park Street',
    subtitle: "In the cultural heart of Kolkata—surrounded by iconic tearooms, Anglo-Indian bistros, bookstores, and colonial landmarks.",
    badge: 'Heritage Boulevard Address',
    hotel: {
      name: 'Grand Horizon Hotel — Kolkata',
      floors: 'Floors 2–7 • Heritage Suites',
      addressLine1: '36 Park Street, Chowringhee',
      addressLine2: 'Kolkata, West Bengal 700016, India',
      fullAddress: '36 Park Street, Kolkata 700016, India',
      phone: '+91 33 4020 3900',
      email: 'kolkata@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Park+Street+Kolkata',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=22.5535,88.3519',
      embedUrl: 'https://maps.google.com/maps?q=Park%20Street%20Kolkata&t=&z=15&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Park%20Street%20Kolkata&t=&z=15&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'La Terrazza Bistro',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Bengali Classic & Continental Bistro',
      hours: '11:30 AM – 11:30 PM Daily',
      description: 'Park Street dining room positioned directly beneath our guest rooms.',
      slug: 'la-terrazza-bistro',
    },
    nearbyPlaces: [
      { name: 'Peter Cat', category: 'Restaurants', distance: '0.2 km', travelTime: '3 min walk', description: 'Legendary Park Street restaurant famous for its Chelo Kebab.', icon: UtensilsCrossed, mapsQuery: 'Peter Cat Park Street Kolkata' },
      { name: 'Flurys Tearoom', category: 'Restaurants', distance: '0.3 km', travelTime: '4 min walk', description: 'Iconic 1927 Swiss confectionery and heritage breakfast spot.', icon: UtensilsCrossed, mapsQuery: 'Flurys Park Street Kolkata' },
      { name: 'Victoria Memorial', category: 'Landmarks', distance: '1.6 km', travelTime: '6 min drive', description: 'Grand marble monument set within lush Maidan gardens.', icon: Landmark, mapsQuery: 'Victoria Memorial Kolkata' },
      { name: 'Netaji Subhas Airport (CCU)', category: 'Transit', distance: '17 km', travelTime: '~40 min drive', description: 'Round-the-clock chauffeur pickups via concierge.', icon: Plane, mapsQuery: 'Kolkata International Airport' },
    ],
  },
  bhubaneswar: {
    heading: 'Find Us in Jaydev Vihar',
    subtitle: 'Set along wide green avenues in Odisha’s Temple City—close to ancient sandstone shrines and coastal Odia cuisine.',
    badge: 'Temple City Address',
    hotel: {
      name: 'Grand Horizon Hotel — Bhubaneswar',
      floors: 'Floors 2–6 • Contemporary Suites',
      addressLine1: '88 Janpath, Jaydev Vihar',
      addressLine2: 'Bhubaneswar, Odisha 751013, India',
      fullAddress: '88 Janpath, Jaydev Vihar, Bhubaneswar 751013, India',
      phone: '+91 674 662 4100',
      email: 'bhubaneswar@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Jaydev+Vihar+Bhubaneswar',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=20.2961,85.8245',
      embedUrl: 'https://maps.google.com/maps?q=Jaydev%20Vihar%20Bhubaneswar&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Jaydev%20Vihar%20Bhubaneswar&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Coastal Odia & North Indian',
      hours: '12:00 PM – 11:00 PM Daily',
      description: 'Refined ground-floor dining hall right underneath our suites.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      { name: 'Dalma', category: 'Restaurants', distance: '1.1 km', travelTime: '5 min drive', description: 'Beloved local kitchen serving authentic Odia thalis.', icon: UtensilsCrossed, mapsQuery: 'Dalma Restaurant Bhubaneswar' },
      { name: 'Kanika', category: 'Restaurants', distance: '0.8 km', travelTime: '4 min drive', description: 'Fine dining highlighting traditional royal recipes of Odisha.', icon: UtensilsCrossed, mapsQuery: 'Kanika Restaurant Mayfair Bhubaneswar' },
      { name: 'Lingaraj Temple', category: 'Landmarks', distance: '7.2 km', travelTime: '18 min drive', description: '11th-century Kalinga sandstone architectural masterpiece.', icon: Landmark, mapsQuery: 'Lingaraj Temple Bhubaneswar' },
      { name: 'Biju Patnaik Airport (BBI)', category: 'Transit', distance: '6.5 km', travelTime: '~18 min drive', description: 'Quick airport transfers arranged at the front desk.', icon: Plane, mapsQuery: 'Bhubaneswar Airport' },
    ],
  },
  guwahati: {
    heading: 'Find Us along GS Road',
    subtitle: 'Gateway to Northeast India beside the mighty Brahmaputra—pairing Assamese hospitality with serene riverfront views.',
    badge: 'Northeast Gateway Address',
    hotel: {
      name: 'Grand Horizon Hotel — Guwahati',
      floors: 'Floors 2–6 • River-Breeze Suites',
      addressLine1: '104 GS Road, Dispur',
      addressLine2: 'Guwahati, Assam 781006, India',
      fullAddress: '104 GS Road, Guwahati, Assam 781006, India',
      phone: '+91 361 710 2900',
      email: 'guwahati@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 11:00 AM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=GS+Road+Guwahati',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=26.1445,91.7362',
      embedUrl: 'https://maps.google.com/maps?q=GS%20Road%20Guwahati&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20GS%20Road%20Guwahati&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'Lotus Pavilion',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Assamese & Pan-Asian Kitchen',
      hours: '12:00 PM – 10:30 PM Daily',
      description: 'Warm dining pavilion located directly underneath our guest rooms.',
      slug: 'lotus-pavilion',
    },
    nearbyPlaces: [
      { name: 'Paradise Restaurant', category: 'Restaurants', distance: '2.1 km', travelTime: '8 min drive', description: 'Famed destination for authentic Assamese thalis and duck curry.', icon: UtensilsCrossed, mapsQuery: 'Paradise Restaurant Guwahati' },
      { name: 'Khorikaa', category: 'Restaurants', distance: '1.2 km', travelTime: '5 min drive', description: 'Contemporary regional dining highlighting Northeastern ingredients.', icon: UtensilsCrossed, mapsQuery: 'Khorikaa GS Road Guwahati' },
      { name: 'Brahmaputra Riverfront', category: 'Landmarks', distance: '4.5 km', travelTime: '14 min drive', description: 'Sweeping sunset cruise views across one of Asia’s greatest rivers.', icon: Landmark, mapsQuery: 'Brahmaputra Riverfront Guwahati' },
      { name: 'Guwahati Airport (GAU)', category: 'Transit', distance: '24 km', travelTime: '~45 min drive', description: 'Chauffeur pickups available anytime via reception.', icon: Plane, mapsQuery: 'Lokpriya Gopinath Bordoloi International Airport Guwahati' },
    ],
  },
  indore: {
    heading: 'Find Us in Vijay Nagar',
    subtitle: "In Central India's cleanest city and culinary capital—steps from vibrant dining plazas and historic Holkar palaces.",
    badge: 'Central India Address',
    hotel: {
      name: 'Grand Horizon Hotel — Indore',
      floors: 'Floors 2–6 • Smart Luxury Suites',
      addressLine1: '55 AB Road, Vijay Nagar',
      addressLine2: 'Indore, Madhya Pradesh 452010, India',
      fullAddress: '55 AB Road, Vijay Nagar, Indore 452010, India',
      phone: '+91 731 478 3200',
      email: 'indore@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Vijay+Nagar+Indore',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=22.7533,75.8937',
      embedUrl: 'https://maps.google.com/maps?q=Vijay%20Nagar%20Indore&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Vijay%20Nagar%20Indore&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Malwa Heritage & North Indian',
      hours: '12:00 PM – 11:30 PM Daily',
      description: 'Celebrated dining room positioned right below our Vijay Nagar suites.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      { name: 'Chappan Dukan', category: 'Restaurants', distance: '4.1 km', travelTime: '12 min drive', description: 'Iconic food lane boasting 56 beloved Indori eateries.', icon: UtensilsCrossed, mapsQuery: 'Chappan Dukan Indore' },
      { name: 'Nafees Restaurant', category: 'Restaurants', distance: '2.8 km', travelTime: '9 min drive', description: 'Classic dining spot for seekh kebabs and aromatic biryani.', icon: UtensilsCrossed, mapsQuery: 'Nafees Restaurant Indore' },
      { name: 'Rajwada Palace', category: 'Landmarks', distance: '6.2 km', travelTime: '18 min drive', description: 'Seven-story historic Holkar palace in the heart of Indore.', icon: Landmark, mapsQuery: 'Rajwada Palace Indore' },
      { name: 'Devi Ahilya Bai Airport (IDR)', category: 'Transit', distance: '12 km', travelTime: '~25 min drive', description: 'Direct airport pickup available through our desk.', icon: Plane, mapsQuery: 'Indore Airport' },
    ],
  },
  nagpur: {
    heading: 'Find Us in Civil Lines',
    subtitle: 'Set amid broad leafy avenues in the geographic center of India—minutes from Zero Mile, fine dining, and business hubs.',
    badge: 'Heart of India Address',
    hotel: {
      name: 'Grand Horizon Hotel — Nagpur',
      floors: 'Floors 2–6 • Classic Suites',
      addressLine1: '16 Wardha Road, Civil Lines',
      addressLine2: 'Nagpur, Maharashtra 440001, India',
      fullAddress: '16 Wardha Road, Civil Lines, Nagpur 440001, India',
      phone: '+91 712 664 1900',
      email: 'nagpur@grandhorizon.com',
      checkInOut: 'Check-in 2:00 PM • Check-out 12:00 PM',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Civil+Lines+Nagpur',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=21.1458,79.0882',
      embedUrl: 'https://maps.google.com/maps?q=Civil%20Lines%20Nagpur&t=&z=14&ie=UTF8&iwloc=&output=embed',
      nearbyRestaurantsEmbedUrl: 'https://maps.google.com/maps?q=restaurants%20near%20Civil%20Lines%20Nagpur&t=&z=14&ie=UTF8&iwloc=&output=embed',
    },
    restaurant: {
      name: 'The Saffron Courtyard',
      floor: 'Ground Floor • Directly Below Hotel',
      cuisine: 'Vidarbha Spice & North Indian',
      hours: '12:00 PM – 11:00 PM Daily',
      description: 'Inviting ground-level restaurant directly underneath our guest rooms.',
      slug: 'the-saffron-courtyard',
    },
    nearbyPlaces: [
      { name: 'Barbeque Sadar', category: 'Restaurants', distance: '1.2 km', travelTime: '5 min drive', description: 'Long-standing Nagpur favorite for kebabs and Mughlai dinners.', icon: UtensilsCrossed, mapsQuery: 'Barbeque Restaurant Sadar Nagpur' },
      { name: 'Haldiram’s Thaat Baat', category: 'Restaurants', distance: '2.1 km', travelTime: '8 min drive', description: 'Acclaimed family dining hall celebrating traditional Indian thalis.', icon: UtensilsCrossed, mapsQuery: 'Thaat Baat Restaurant Nagpur' },
      { name: 'Zero Mile Stone', category: 'Landmarks', distance: '1.1 km', travelTime: '5 min drive', description: 'Historic colonial monument marking the geographic center of India.', icon: Landmark, mapsQuery: 'Zero Mile Stone Nagpur' },
      { name: 'Dr. Babasaheb Ambedkar Airport (NAG)', category: 'Transit', distance: '8.5 km', travelTime: '~20 min drive', description: 'Airport chauffeur service arranged 24/7 by reception.', icon: Plane, mapsQuery: 'Nagpur International Airport' },
    ],
  },
};

// Backwards-compatible named exports (used by RoomDetailPage)
export const HOTEL_LOCATION = LOCATION_DETAILS.mumbai.hotel;
export const NEARBY_PLACES = LOCATION_DETAILS.mumbai.nearbyPlaces;

const PLACE_CATEGORIES = ['All', 'Restaurants', 'Landmarks', 'Culture', 'Shopping', 'Transit'];

export const LocationSection = ({ id = 'location', mutedBg = false }) => {
  const { hash } = useLocation();
  const { locationCode } = useLocationPricing();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [mapMode, setMapMode] = useState('property'); // 'property' | 'restaurants' | custom query string
  const [customMapLabel, setCustomMapLabel] = useState('');

  const details = LOCATION_DETAILS[locationCode] || LOCATION_DETAILS.mumbai;
  const { hotel, restaurant, nearbyPlaces } = details;

  useEffect(() => {
    setMapMode('property');
    setCustomMapLabel('');
    setSelectedCategory('All');
  }, [locationCode]);

  useEffect(() => {
    if (hash === `#${id}`) {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [hash, id]);

  const filteredPlaces = useMemo(() => {
    if (selectedCategory === 'All') return nearbyPlaces;
    return nearbyPlaces.filter((place) => place.category === selectedCategory);
  }, [nearbyPlaces, selectedCategory]);

  const activeEmbedUrl = useMemo(() => {
    if (mapMode === 'restaurants') return hotel.nearbyRestaurantsEmbedUrl;
    if (mapMode && mapMode !== 'property') {
      return `https://maps.google.com/maps?q=${encodeURIComponent(mapMode)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
    }
    return hotel.embedUrl;
  }, [mapMode, hotel]);

  const focusPlaceOnMap = (place) => {
    setMapMode(place.mapsQuery);
    setCustomMapLabel(place.name);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const nearbyRestaurantCount = useMemo(
    () => nearbyPlaces.filter((p) => p.category === 'Restaurants').length,
    [nearbyPlaces]
  );

  return (
    <section
      id={id}
      className={`scroll-mt-20 py-12 sm:py-16 ${mutedBg ? 'bg-sand/40' : ''}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Location, Hotel &amp; Dining Map
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-navy sm:text-3xl">
              {details.heading}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-navy/70">{details.subtitle}</p>
          </div>
          <a
            href={hotel.directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full shrink-0 sm:w-auto"
          >
            <Navigation className="h-4 w-4 text-gold" /> Get Directions
          </a>
        </div>

        {/* Map + Stacked Hotel (Top) / Restaurant (Bottom) */}
        <div className="mt-6 grid gap-5 sm:mt-8 lg:grid-cols-5 lg:gap-6">
          {/* Left: Interactive Map focusing on Hotel & Nearby Restaurants */}
          <div className="card-surface flex flex-col overflow-hidden lg:col-span-3">
            <div className="flex items-center justify-between gap-2 border-b border-navy/10 bg-cream/70 px-3 py-2.5 sm:px-4">
              <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => {
                    setMapMode('property');
                    setCustomMapLabel('');
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    mapMode === 'property'
                      ? 'bg-navy text-gold shadow-sm'
                      : 'border border-navy/15 bg-white text-navy/75 hover:border-navy'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" /> Hotel &amp; Restaurant
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMapMode('restaurants');
                    setCustomMapLabel('');
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    mapMode === 'restaurants'
                      ? 'bg-navy text-gold shadow-sm'
                      : 'border border-navy/15 bg-white text-navy/75 hover:border-navy'
                  }`}
                >
                  <UtensilsCrossed className="h-3.5 w-3.5" /> Nearby Restaurants ({nearbyRestaurantCount})
                </button>
                {customMapLabel && (
                  <span className="shrink-0 rounded-full bg-gold/20 px-2.5 py-1 text-[11px] font-semibold text-navy">
                    Showing: {customMapLabel}
                  </span>
                )}
              </div>
              <a
                href={hotel.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-gold-dark hover:underline"
              >
                Open Map <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="relative h-72 w-full shrink-0 overflow-hidden bg-sand/70 sm:h-96 lg:h-auto lg:min-h-[420px] lg:flex-1">
              {/* Mobile & Tablet: 100% responsive Leaflet map (avoids Google output=embed viewport shrinking) */}
              <div className="h-full w-full lg:hidden">
                <MobileInteractiveMap
                  hotel={hotel}
                  restaurant={restaurant}
                  mapMode={mapMode}
                  customMapLabel={customMapLabel}
                />
              </div>

              {/* Desktop: existing Google Maps embed unchanged */}
              <iframe
                key={activeEmbedUrl}
                title={`${hotel.name} & Nearby Restaurants Map`}
                src={activeEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="hidden h-full w-full border-0 lg:block"
              />

              {/* Stacked building focus legend: Hotel on TOP, Restaurant DOWN */}
              <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 flex flex-col overflow-hidden rounded-xl border border-navy/15 bg-white/95 shadow-lg backdrop-blur sm:bottom-3 sm:left-3">
                <div className="flex items-center gap-2 border-b border-navy/10 bg-navy px-2.5 py-1 text-white sm:px-3 sm:py-1.5">
                  <BedDouble className="h-3 w-3 shrink-0 text-gold sm:h-3.5 sm:w-3.5" />
                  <span className="text-[10px] font-semibold sm:text-[11px]">
                    Hotel • Upper Floors
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-white px-2.5 py-1 text-navy sm:px-3 sm:py-1.5">
                  <UtensilsCrossed className="h-3 w-3 shrink-0 text-gold-dark sm:h-3.5 sm:w-3.5" />
                  <span className="text-[10px] font-semibold sm:text-[11px]">
                    Restaurant • Ground Floor
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: 2-Tier Vertical Stack — HOTEL ON TOP, RESTAURANT BELOW */}
          <div className="flex flex-col gap-0 lg:col-span-2">
            {/* TOP: HOTEL CARD */}
            <div className="card-surface rounded-b-none border-b-0 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold">
                  <BedDouble className="h-3.5 w-3.5" /> Hotel • Upper Level
                </span>
                <span className="text-[11px] font-semibold text-navy/55">{hotel.floors}</span>
              </div>
              <h3 className="mt-2.5 font-serif text-lg font-bold text-navy sm:text-xl">
                {hotel.name}
              </h3>

              <ul className="mt-3 space-y-2.5 text-sm text-navy/80">
                <li className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sand/70 text-gold-dark">
                    <MapPin className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-navy sm:text-sm">
                      {hotel.addressLine1}
                    </p>
                    <p className="text-xs text-navy/65">{hotel.addressLine2}</p>
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sand/70 text-gold-dark">
                    <Clock className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-navy">Reception &amp; Concierge: 24/7</p>
                    <p className="text-[11px] text-navy/65">{hotel.checkInOut}</p>
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sand/70 text-gold-dark">
                    <Phone className="h-3.5 w-3.5" />
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                    <a
                      href={`tel:${hotel.phone.replace(/\s+/g, '')}`}
                      className="font-semibold text-navy hover:text-gold-dark"
                    >
                      {hotel.phone}
                    </a>
                    <a
                      href={`mailto:${hotel.email}`}
                      className="inline-flex min-w-0 items-center gap-1 break-all text-navy/70 hover:text-gold-dark"
                    >
                      <Mail className="h-3 w-3 shrink-0" /> {hotel.email}
                    </a>
                  </div>
                </li>
              </ul>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link to="/rooms" className="btn-primary w-full py-2 text-xs">
                  <BedDouble className="h-3.5 w-3.5 text-gold" /> Explore Rooms
                </Link>
                <a
                  href={`tel:${hotel.phone.replace(/\s+/g, '')}`}
                  className="btn-outline w-full py-2 text-xs"
                >
                  <Phone className="h-3.5 w-3.5" /> Call Desk
                </a>
              </div>
            </div>

            {/* Visual Level Connector */}
            <div className="flex items-center justify-center gap-2 border-x border-navy/10 bg-sand/70 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-navy/60">
              <ArrowDown className="h-3 w-3 text-gold-dark" /> Directly Below Hotel <ArrowDown className="h-3 w-3 text-gold-dark" />
            </div>

            {/* BOTTOM: RESTAURANT CARD */}
            <div className="card-surface flex flex-1 flex-col justify-between rounded-t-none border-t border-gold/30 bg-gradient-to-b from-cream/90 to-white p-4 sm:p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/25 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-navy">
                    <UtensilsCrossed className="h-3.5 w-3.5 text-gold-dark" /> Restaurant • Ground Level
                  </span>
                  <span className="text-[11px] font-semibold text-gold-dark">
                    {restaurant.cuisine}
                  </span>
                </div>
                <h3 className="mt-2 font-serif text-lg font-bold text-navy sm:text-xl">
                  {restaurant.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-navy/70">
                  {restaurant.description}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-navy/75">
                  <Clock className="h-3.5 w-3.5 text-gold-dark" /> {restaurant.hours} •{' '}
                  {restaurant.floor}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-navy/10 pt-3">
                <Link
                  to={`/reserve-table?restaurant=${restaurant.slug}`}
                  className="btn-gold w-full py-2 text-xs"
                >
                  <UtensilsCrossed className="h-3.5 w-3.5" /> Reserve Table
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMapMode('restaurants');
                    setSelectedCategory('Restaurants');
                    setCustomMapLabel('');
                  }}
                  className="btn-outline w-full py-2 text-xs"
                >
                  <MapPin className="h-3.5 w-3.5" /> Nearby Dining
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Nearby Restaurants & Attractions */}
        <div className="mt-10 sm:mt-12">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-serif text-xl font-bold text-navy sm:text-2xl">
                Nearby Restaurants &amp; Attractions
              </h3>
              <p className="mt-0.5 text-xs text-navy/65 sm:text-sm">
                Handpicked dining spots, landmarks, and transit around {hotel.addressLine1}.
              </p>
            </div>

            <div className="no-scrollbar -mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {PLACE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    selectedCategory === cat
                      ? 'bg-navy text-gold shadow-sm'
                      : 'border border-navy/15 bg-white text-navy/75 hover:border-navy'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {filteredPlaces.map((place) => {
              const Icon = place.icon;
              const isRestaurant = place.category === 'Restaurants';
              const placeUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                place.mapsQuery
              )}`;
              return (
                <div
                  key={place.name}
                  className={`card-surface flex flex-col justify-between p-4 transition hover:border-gold/50 ${
                    isRestaurant ? 'border-gold/30 bg-cream/40' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isRestaurant ? 'bg-gold/25 text-navy' : 'bg-navy text-gold'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-gold-dark">
                          {place.category}
                        </span>
                        <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-semibold text-navy">
                          {place.distance}
                        </span>
                      </div>
                      <h4 className="mt-1 font-serif text-base font-bold text-navy">
                        {place.name}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-navy/70">
                        {place.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-navy/10 pt-2.5 text-xs">
                    <span className="font-medium text-navy/60">{place.travelTime}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => focusPlaceOnMap(place)}
                        className="font-semibold text-navy hover:text-gold-dark hover:underline"
                      >
                        Focus Map
                      </button>
                      <a
                        href={placeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-gold-dark hover:underline"
                      >
                        Directions <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
