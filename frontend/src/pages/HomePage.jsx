import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  Calendar,
  ChefHat,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { roomsApi, foodsApi, reviewsApi } from '../services/api';
import { useLocationPricing } from '../context/LocationContext';
import { useToast } from '../context/ToastContext';
import { FEATURED_LOCATION_CODES, groupLocationsByRegion } from '../utils/locations';
import { addDaysToISODate, formatCurrency, getTodayLocalISO } from '../utils/formatters';
import { StarRating } from '../components/StarRating';
import { CardSkeleton } from '../components/LoadingSpinner';
import { LocationSection } from '../components/LocationSection';

export const HomePage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const {
    locations,
    locationCode,
    hasSelectedLocation,
    selectedLocation,
    setLocationCode,
    taxRate,
    getAdjustedPrice,
  } = useLocationPricing();
  const [rooms, setRooms] = useState([]);
  const [foods, setFoods] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const todayISO = getTodayLocalISO();
  const [checkIn, setCheckIn] = useState(addDaysToISODate(todayISO, 1));
  const [checkOut, setCheckOut] = useState(addDaysToISODate(todayISO, 3));
  const [guests, setGuests] = useState(2);

  const minCheckOut = addDaysToISODate(checkIn >= todayISO ? checkIn : todayISO, 1);

  const handleCheckInChange = (val) => {
    setCheckIn(val);
    if (val && checkOut <= val) {
      setCheckOut(addDaysToISODate(val, 1));
    }
  };

  const loadHomeData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [r, f, rev] = await Promise.all([
        roomsApi.getAll(),
        foodsApi.getAll({ availableOnly: 'true' }),
        reviewsApi.getAll(),
      ]);
      setRooms(r.slice(0, 3));
      setFoods(f.slice(0, 4));
      setReviews(rev.slice(0, 3));
    } catch (err) {
      setLoadError(err.message || 'Unable to load hotel data right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!hasSelectedLocation) {
      toast.error('Please select a location before checking availability.');
      return;
    }
    if (checkIn < todayISO) return;
    navigate(`/rooms?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1800&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/90 to-navy/50" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold sm:px-4 sm:text-xs sm:tracking-[0.2em]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" /> Coastal Luxury & Culinary Excellence
            </span>
            <h1 className="mt-4 font-serif text-[2rem] font-bold leading-[1.15] text-white sm:mt-5 sm:text-5xl lg:text-6xl">
              Sanctuary by the Sea, Crafted for the Senses.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-cream/80 sm:mt-5 sm:text-lg">
              Experience serene suites, seamless in-room concierge, and heritage fine dining unified in one effortless hospitality platform.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-4">
              <Link to="/rooms" className="btn-gold w-full px-6 py-3 sm:w-auto">
                Explore Suites <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/menu"
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 sm:w-auto"
              >
                <UtensilsCrossed className="h-4 w-4 text-gold" /> View Dining Menu
              </Link>
            </div>
          </div>

          {/* Availability Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mt-9 grid gap-3.5 rounded-2xl border border-white/15 bg-white p-4 text-navy shadow-2xl sm:mt-12 sm:grid-cols-2 sm:gap-4 sm:p-5 lg:grid-cols-5"
          >
            <div className="min-w-0">
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Location
              </label>
              <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-navy/15 px-3 py-2">
                <MapPin className="h-4 w-4 shrink-0 text-gold-dark" />
                <select
                  value={locationCode}
                  onChange={(e) => setLocationCode(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-base font-medium focus:outline-none sm:text-sm"
                  aria-label="Select hotel location"
                  required
                >
                  <option value="">Select Location</option>
                  {groupLocationsByRegion(locations).map((group) => (
                    <optgroup key={group.region} label={group.region}>
                      {group.items.map((loc) => (
                        <option key={loc.code} value={loc.code}>
                          {loc.name} ({loc.state})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <p className="mt-1 truncate text-[10px] font-medium text-gold-dark">
                {hasSelectedLocation
                  ? `${selectedLocation.priceNote} • ${taxRate}% GST`
                  : `Select a city to book • ${taxRate}% GST`}
              </p>
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Check-in Date
              </label>
              <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-navy/15 px-3 py-2">
                <Calendar className="h-4 w-4 shrink-0 text-gold-dark" />
                <input
                  type="date"
                  min={todayISO}
                  value={checkIn}
                  onChange={(e) => handleCheckInChange(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-base font-medium focus:outline-none sm:text-sm"
                  required
                />
              </div>
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Check-out Date
              </label>
              <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-navy/15 px-3 py-2">
                <Calendar className="h-4 w-4 shrink-0 text-gold-dark" />
                <input
                  type="date"
                  min={minCheckOut}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-base font-medium focus:outline-none sm:text-sm"
                  required
                />
              </div>
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Guests
              </label>
              <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-navy/15 px-3 py-2">
                <Users className="h-4 w-4 shrink-0 text-gold-dark" />
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full min-w-0 bg-transparent text-base font-medium focus:outline-none sm:text-sm"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn-primary w-full justify-center py-3">
                Check Availability
              </button>
            </div>
          </form>
          <div className="no-scrollbar mt-6 flex items-center gap-2 overflow-x-auto pb-1">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cream/75">
              <MapPin className="h-3.5 w-3.5 text-gold" /> All India ({locations.length}):
            </span>
            {FEATURED_LOCATION_CODES.map((code) => {
              const loc = locations.find((l) => l.code === code);
              if (!loc) return null;
              const active = loc.code === locationCode;
              return (
                <button
                  key={loc.code}
                  type="button"
                  onClick={() => setLocationCode(loc.code)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-gold text-navy shadow'
                      : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {loc.name}
                </button>
              );
            })}
            {!FEATURED_LOCATION_CODES.includes(locationCode) && (
              <span className="shrink-0 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-navy shadow">
                {selectedLocation.name}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section className="border-b border-navy/10 bg-sand/50 py-8 sm:py-10">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:grid-cols-3 sm:gap-6 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3.5">
            <div className="rounded-xl bg-navy p-2.5 text-gold">
              <BedDouble className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-base font-semibold text-navy">Instant Availability</h3>
              <p className="mt-1 text-xs text-navy/70">
                Real-time conflict-protected room reservations with unified stay billing.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <div className="rounded-xl bg-navy p-2.5 text-gold">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-base font-semibold text-navy">Curated Gastronomy</h3>
              <p className="mt-1 text-xs text-navy/70">
                Dine at our rooftop lounge, reserve a patio table, or order directly to your suite.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <div className="rounded-xl bg-navy p-2.5 text-gold">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-base font-semibold text-navy">Verified Checkout</h3>
              <p className="mt-1 text-xs text-navy/70">
                Razorpay-secured payments and sequential GST tax invoices ready to print.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Rooms */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {loadError && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <span>{loadError}</span>
            <button type="button" onClick={loadHomeData} className="btn-outline border-rose-200 py-1.5 text-xs text-rose-800 hover:bg-rose-100">
              Retry
            </button>
          </div>
        )}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Accommodations
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-navy sm:text-3xl">
              Featured Suites & Rooms
            </h2>
            <p className="mt-1 text-xs text-navy/65">
              Showing rates for <strong className="text-navy">{selectedLocation.label}</strong> ({selectedLocation.priceNote}) • {taxRate}% GST
            </p>
          </div>
          <Link to="/rooms" className="btn-outline w-full sm:w-auto">
            View All Rooms <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 sm:mt-8">
          {loading ? (
            <CardSkeleton count={3} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {rooms.map((room) => (
                <div key={room._id} className="card-surface flex flex-col overflow-hidden">
                  <div className="relative h-48 overflow-hidden sm:h-56">
                    <img
                      src={room.images?.[0] || 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80'}
                      alt={room.title}
                      className="h-full w-full object-cover transition duration-500 hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-navy/85 px-3 py-1 text-xs font-semibold text-gold backdrop-blur">
                      {room.category}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-lg font-bold text-navy sm:text-xl">{room.title}</h3>
                      <span className="shrink-0 text-xs font-semibold text-navy/60">
                        #{room.roomNumber}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-navy/70">{room.description}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-navy/60">
                      <span>Up to {room.capacity} guests</span>
                      {room.reviewCount > 0 && <StarRating rating={room.averageRating} />}
                    </div>
                    <div className="mt-auto pt-4">
                      <div className="flex items-center justify-between gap-2 border-t border-navy/10 pt-4">
                        <div className="min-w-0">
                          <span className="text-base font-bold text-navy sm:text-lg">
                            {formatCurrency(getAdjustedPrice(room.nightlyPrice))}
                          </span>
                          <span className="text-xs text-navy/60"> / night</span>
                        </div>
                        <Link to={`/rooms/${room._id}`} className="btn-primary shrink-0 py-2 text-xs sm:text-sm">
                          View & Book
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Culinary Preview */}
      <section className="bg-sand/40 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
                The Horizon Kitchen
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-navy sm:text-3xl">
                Signature Culinary Creations
              </h2>
              <p className="mt-1 text-xs text-navy/65">
                Menu prices adjusted for <strong className="text-navy">{selectedLocation.name}</strong> ({selectedLocation.priceNote}) • {taxRate}% GST
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-3">
              <Link to="/reserve-table" className="btn-outline w-full sm:w-auto">
                Reserve a Table
              </Link>
              <Link to="/menu" className="btn-gold w-full sm:w-auto">
                Full Menu <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
            {foods.map((food) => (
              <div key={food._id} className="card-surface flex flex-col overflow-hidden">
                <img
                  src={food.image || '/images/food-placeholder.svg'}
                  alt={food.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/images/food-placeholder.svg';
                  }}
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-dark">
                      {food.category?.name}
                    </span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        food.isVegetarian ? 'bg-emerald-600' : 'bg-rose-600'
                      }`}
                      title={food.isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
                    />
                  </div>
                  <h3 className="mt-1 font-serif text-base font-bold text-navy sm:text-lg">{food.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-navy/70">{food.description}</p>
                  <div className="mt-auto flex items-center justify-between pt-3.5">
                    <span className="font-bold text-navy">
                      {formatCurrency(getAdjustedPrice(food.price))}
                    </span>
                    <Link to="/menu" className="text-xs font-semibold text-gold-dark hover:underline">
                      Order Now →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Guest Testimonials */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Guest Impressions
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-navy sm:text-3xl">
              Words from Our Guests
            </h2>
          </div>
          <div className="mt-7 grid gap-4 sm:mt-10 sm:gap-6 md:grid-cols-3">
            {reviews.map((rev) => (
              <div key={rev._id} className="card-surface flex flex-col justify-between p-4 sm:p-6">
                <div>
                  <StarRating rating={rev.rating} />
                  {rev.title && (
                    <h4 className="mt-3 font-serif text-lg font-semibold text-navy">{rev.title}</h4>
                  )}
                  <p className="mt-2 text-sm leading-relaxed text-navy/75">“{rev.comment}”</p>
                </div>
                <div className="mt-5 border-t border-navy/10 pt-3 flex items-center justify-between text-xs text-navy/60">
                  <span className="font-semibold text-navy">{rev.user?.name || 'Guest'}</span>
                  <span>{rev.room?.title || rev.foodItem?.name || 'Verified Stay'}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Hotel Location & Nearby Places */}
      <LocationSection mutedBg />
    </div>
  );
};
