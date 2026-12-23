export const DEFAULT_TAX_RATE = 5;

export const REGION_ORDER = [
  'North India',
  'South India',
  'West India',
  'East & Northeast',
  'Central India',
];

export const FALLBACK_LOCATIONS = [
  // West India
  {
    code: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    region: 'West India',
    area: 'Colaba, Marine Promenade',
    label: 'Mumbai — Colaba',
    multiplier: 1.0,
    priceNote: 'Standard pricing',
  },
  {
    code: 'goa',
    name: 'Goa',
    state: 'Goa',
    region: 'West India',
    area: 'Candolim Beachfront',
    label: 'Goa — Candolim Beach',
    multiplier: 1.15,
    priceNote: '15% coastal peak rates',
  },
  {
    code: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    region: 'West India',
    area: 'Koregaon Park',
    label: 'Pune — Koregaon Park',
    multiplier: 0.92,
    priceNote: '8% lower rates',
  },
  {
    code: 'ahmedabad',
    name: 'Ahmedabad',
    state: 'Gujarat',
    region: 'West India',
    area: 'SG Highway, Navrangpura',
    label: 'Ahmedabad — Navrangpura',
    multiplier: 0.85,
    priceNote: '15% lower rates',
  },

  // North India
  {
    code: 'delhi',
    name: 'New Delhi',
    state: 'Delhi NCR',
    region: 'North India',
    area: 'Chanakyapuri, Diplomatic Enclave',
    label: 'New Delhi — Chanakyapuri',
    multiplier: 1.05,
    priceNote: '5% capital rates',
  },
  {
    code: 'jaipur',
    name: 'Jaipur',
    state: 'Rajasthan',
    region: 'North India',
    area: 'Civil Lines Heritage',
    label: 'Jaipur — Civil Lines',
    multiplier: 0.85,
    priceNote: '15% heritage value rates',
  },
  {
    code: 'udaipur',
    name: 'Udaipur',
    state: 'Rajasthan',
    region: 'North India',
    area: 'Lake Pichola Promenade',
    label: 'Udaipur — Lake Pichola',
    multiplier: 1.1,
    priceNote: '10% lakefront rates',
  },
  {
    code: 'agra',
    name: 'Agra',
    state: 'Uttar Pradesh',
    region: 'North India',
    area: 'Taj East Gate Road',
    label: 'Agra — Taj East Gate',
    multiplier: 0.82,
    priceNote: '18% lower rates',
  },
  {
    code: 'chandigarh',
    name: 'Chandigarh',
    state: 'Chandigarh',
    region: 'North India',
    area: 'Sector 17 Plaza',
    label: 'Chandigarh — Sector 17',
    multiplier: 0.9,
    priceNote: '10% lower rates',
  },
  {
    code: 'shimla',
    name: 'Shimla',
    state: 'Himachal Pradesh',
    region: 'North India',
    area: 'The Mall Road Ridge',
    label: 'Shimla — Mall Road',
    multiplier: 1.08,
    priceNote: '8% hill station rates',
  },
  {
    code: 'srinagar',
    name: 'Srinagar',
    state: 'Jammu & Kashmir',
    region: 'North India',
    area: 'Boulevard Road, Dal Lake',
    label: 'Srinagar — Dal Lake',
    multiplier: 1.12,
    priceNote: '12% valley peak rates',
  },
  {
    code: 'varanasi',
    name: 'Varanasi',
    state: 'Uttar Pradesh',
    region: 'North India',
    area: 'Assi Ghat Riverfront',
    label: 'Varanasi — Assi Ghat',
    multiplier: 0.8,
    priceNote: '20% lower rates',
  },

  // South India
  {
    code: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    region: 'South India',
    area: 'Indiranagar, MG Road',
    label: 'Bengaluru — Indiranagar',
    multiplier: 0.9,
    priceNote: '10% lower rates',
  },
  {
    code: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    region: 'South India',
    area: 'Marina Beach, Mylapore',
    label: 'Chennai — Mylapore',
    multiplier: 0.88,
    priceNote: '12% lower rates',
  },
  {
    code: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    region: 'South India',
    area: 'Banjara Hills, Road No. 12',
    label: 'Hyderabad — Banjara Hills',
    multiplier: 0.86,
    priceNote: '14% lower rates',
  },
  {
    code: 'kochi',
    name: 'Kochi',
    state: 'Kerala',
    region: 'South India',
    area: 'Fort Kochi Harbour',
    label: 'Kochi — Fort Kochi',
    multiplier: 0.92,
    priceNote: '8% lower rates',
  },
  {
    code: 'mysuru',
    name: 'Mysuru',
    state: 'Karnataka',
    region: 'South India',
    area: 'Sayyaji Rao Road, Palace Quarter',
    label: 'Mysuru — Palace Quarter',
    multiplier: 0.8,
    priceNote: '20% lower rates',
  },

  // East & Northeast India
  {
    code: 'kolkata',
    name: 'Kolkata',
    state: 'West Bengal',
    region: 'East & Northeast',
    area: 'Park Street, Chowringhee',
    label: 'Kolkata — Park Street',
    multiplier: 0.84,
    priceNote: '16% lower rates',
  },
  {
    code: 'bhubaneswar',
    name: 'Bhubaneswar',
    state: 'Odisha',
    region: 'East & Northeast',
    area: 'Jaydev Vihar, Janpath',
    label: 'Bhubaneswar — Janpath',
    multiplier: 0.78,
    priceNote: '22% lower rates',
  },
  {
    code: 'guwahati',
    name: 'Guwahati',
    state: 'Assam',
    region: 'East & Northeast',
    area: 'GS Road, Brahmaputra Riverfront',
    label: 'Guwahati — GS Road',
    multiplier: 0.82,
    priceNote: '18% lower rates',
  },

  // Central India
  {
    code: 'indore',
    name: 'Indore',
    state: 'Madhya Pradesh',
    region: 'Central India',
    area: 'Vijay Nagar, AB Road',
    label: 'Indore — Vijay Nagar',
    multiplier: 0.78,
    priceNote: '22% lower rates',
  },
  {
    code: 'nagpur',
    name: 'Nagpur',
    state: 'Maharashtra',
    region: 'Central India',
    area: 'Civil Lines, Wardha Road',
    label: 'Nagpur — Civil Lines',
    multiplier: 0.8,
    priceNote: '20% lower rates',
  },
];

export const FEATURED_LOCATION_CODES = [
  'mumbai',
  'delhi',
  'bengaluru',
  'hyderabad',
  'chennai',
  'kolkata',
  'goa',
  'jaipur',
  'kochi',
  'udaipur',
  'shimla',
  'guwahati',
];

export const groupLocationsByRegion = (locations = FALLBACK_LOCATIONS) => {
  const map = new Map();
  for (const loc of locations) {
    const region = loc.region || 'Other Regions';
    if (!map.has(region)) map.set(region, []);
    map.get(region).push(loc);
  }
  const ordered = [];
  for (const region of REGION_ORDER) {
    if (map.has(region)) {
      ordered.push({ region, items: map.get(region) });
      map.delete(region);
    }
  }
  for (const [region, items] of map.entries()) {
    ordered.push({ region, items });
  }
  return ordered;
};

export const resolveLocation = (code, locations = FALLBACK_LOCATIONS) => {
  if (!code) return locations[0] || FALLBACK_LOCATIONS[0];
  const key = String(code).trim().toLowerCase();
  return (
    locations.find((l) => l.code === key || l.name.toLowerCase() === key) ||
    locations[0] ||
    FALLBACK_LOCATIONS[0]
  );
};

export const applyLocationPrice = (basePrice, locationCode, locations = FALLBACK_LOCATIONS) => {
  const loc = resolveLocation(locationCode, locations);
  return Math.round(Number(basePrice || 0) * loc.multiplier);
};
