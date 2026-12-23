import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BedDouble, Calendar, MapPin, Search, Users } from 'lucide-react';
import { roomsApi } from '../services/api';
import { useLocationPricing } from '../context/LocationContext';
import { groupLocationsByRegion } from '../utils/locations';
import { addDaysToISODate, formatCurrency, getTodayLocalISO } from '../utils/formatters';
import { StarRating } from '../components/StarRating';
import { StatusBadge } from '../components/StatusBadge';
import { CardSkeleton } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';

const CATEGORIES = ['All', 'Single', 'Double', 'Deluxe', 'Family'];

export const RoomsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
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

  const todayISO = getTodayLocalISO();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const initialCheckIn = searchParams.get('checkIn') || '';
  const safeInitialCheckIn = initialCheckIn && initialCheckIn >= todayISO ? initialCheckIn : '';
  const [checkIn, setCheckIn] = useState(safeInitialCheckIn);
  const [checkOut, setCheckOut] = useState(
    safeInitialCheckIn ? searchParams.get('checkOut') || '' : ''
  );
  const [guests, setGuests] = useState(Number(searchParams.get('guests')) || 1);
  const [nightsInfo, setNightsInfo] = useState(null);

  const minCheckOut = addDaysToISODate(checkIn && checkIn >= todayISO ? checkIn : todayISO, 1);

  const handleCheckInChange = (val) => {
    setCheckIn(val);
    if (val && checkOut && checkOut <= val) {
      setCheckOut(addDaysToISODate(val, 1));
    }
  };

  const loadRooms = useCallback(async () => {
    setLoading(true);
    try {
      if (checkIn && checkOut) {
        const res = await roomsApi.checkAvailability({
          checkIn,
          checkOut,
          category: category !== 'All' ? category : undefined,
          guests,
        });
        setRooms(res.rooms);
        setNightsInfo(res.nights);
      } else {
        const res = await roomsApi.getAll({
          category: category !== 'All' ? category : undefined,
          minCapacity: guests > 1 ? guests : undefined,
        });
        setRooms(res);
        setNightsInfo(null);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [checkIn, checkOut, category, guests, toast]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const handleAvailabilitySubmit = (e) => {
    e.preventDefault();
    if (checkIn && checkIn < todayISO) {
      toast.error('Check-in date must be today or a future date.');
      return;
    }
    if (checkIn && checkOut && checkOut <= checkIn) {
      toast.error('Check-out date must be after check-in date.');
      return;
    }
    const params = {};
    if (category !== 'All') params.category = category;
    if (checkIn) params.checkIn = checkIn;
    if (checkOut) params.checkOut = checkOut;
    if (guests > 1) params.guests = String(guests);
    setSearchParams(params);
    loadRooms();
  };

  const clearDates = () => {
    setCheckIn('');
    setCheckOut('');
    setGuests(1);
    setSearchParams(category !== 'All' ? { category } : {});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
            Boarding & Lodging
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-navy sm:text-4xl">
            Suites & Accommodations
          </h1>
          <p className="mt-1.5 text-sm text-navy/70">
            {hasSelectedLocation ? (
              <>
                Showing <strong className="text-navy">{selectedLocation.label}</strong> rates ({selectedLocation.priceNote}) • {taxRate}% GST.
              </>
            ) : (
              <>Select a city to view location-specific pricing and book a room.</>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-navy/15 bg-white px-3 py-2">
          <MapPin className="h-4 w-4 shrink-0 text-gold-dark" />
          <select
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
            className="bg-transparent text-sm font-semibold text-navy focus:outline-none"
            aria-label="Select location"
          >
            <option value="">Select Location</option>
            {groupLocationsByRegion(locations).map((group) => (
              <optgroup key={group.region} label={group.region}>
                {group.items.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.name} ({loc.priceNote})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>

      {!hasSelectedLocation && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          Please select a location above before booking a hotel room.
        </div>
      )}

      {/* Filter & Availability Bar */}
      <form
        onSubmit={handleAvailabilitySubmit}
        className="card-surface mt-6 grid gap-3.5 p-4 sm:mt-8 sm:grid-cols-2 sm:gap-4 sm:p-5 lg:grid-cols-5"
      >
        <div className="min-w-0">
          <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
            Check-in
          </label>
          <div className="mt-1 flex items-center gap-2 rounded-lg border border-navy/15 px-3 py-2">
            <Calendar className="h-4 w-4 shrink-0 text-gold-dark" />
            <input
              type="date"
              min={todayISO}
              value={checkIn}
              onChange={(e) => handleCheckInChange(e.target.value)}
              className="w-full min-w-0 bg-transparent text-base focus:outline-none sm:text-sm"
            />
          </div>
        </div>
        <div className="min-w-0">
          <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
            Check-out
          </label>
          <div className="mt-1 flex items-center gap-2 rounded-lg border border-navy/15 px-3 py-2">
            <Calendar className="h-4 w-4 shrink-0 text-gold-dark" />
            <input
              type="date"
              min={minCheckOut}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full min-w-0 bg-transparent text-base focus:outline-none sm:text-sm"
            />
          </div>
        </div>
        <div className="min-w-0">
          <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
            Guests
          </label>
          <div className="mt-1 flex items-center gap-2 rounded-lg border border-navy/15 px-3 py-2">
            <Users className="h-4 w-4 shrink-0 text-gold-dark" />
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full min-w-0 bg-transparent text-base focus:outline-none sm:text-sm"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Guest' : 'Guests'}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-end gap-2 lg:col-span-2">
          <button type="submit" className="btn-primary flex-1 justify-center py-2.5">
            <Search className="h-4 w-4" /> Check Availability
          </button>
          {(checkIn || checkOut) && (
            <button type="button" onClick={clearDates} className="btn-outline shrink-0 py-2.5">
              Reset
            </button>
          )}
        </div>
      </form>

      {/* Category Pills */}
      <div className="mt-5 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
        <div className="no-scrollbar -mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                category === cat
                  ? 'bg-navy text-gold shadow-sm'
                  : 'border border-navy/15 bg-white text-navy/75 hover:border-navy'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        {nightsInfo && (
          <p className="text-xs font-medium text-emerald-700 sm:text-sm">
            Showing {rooms.length} available room(s) for {nightsInfo} night(s)
          </p>
        )}
      </div>

      {/* Room Cards */}
      <div className="mt-6 sm:mt-8">
        {loading ? (
          <CardSkeleton count={6} />
        ) : rooms.length === 0 ? (
          <div className="card-surface p-8 text-center sm:p-12">
            <BedDouble className="mx-auto h-10 w-10 text-navy/30" />
            <h3 className="mt-3 font-serif text-xl font-bold text-navy">No Rooms Available</h3>
            <p className="mt-1 text-sm text-navy/60">
              Try adjusting your dates, guest count, or room category.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {rooms.map((room) => {
              const detailUrl =
                checkIn && checkOut
                  ? `/rooms/${room._id}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`
                  : `/rooms/${room._id}`;
              return (
                <div key={room._id} className="card-surface flex flex-col overflow-hidden">
                  <div className="relative h-48 overflow-hidden sm:h-56">
                    <img
                      src={room.images?.[0] || 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80'}
                      alt={room.title}
                      className="h-full w-full object-cover transition duration-500 hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-navy/85 px-3 py-1 text-xs font-semibold text-gold">
                      {room.category}
                    </span>
                    <div className="absolute right-3 top-3">
                      <StatusBadge status={room.status} />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">{room.title}</h2>
                      <span className="shrink-0 text-xs font-semibold text-navy/60">
                        Room {room.roomNumber}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-navy/70">{room.description}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {room.amenities?.slice(0, 3).map((am) => (
                        <span
                          key={am}
                          className="rounded-md bg-sand/70 px-2 py-0.5 text-[11px] font-medium text-navy/80"
                        >
                          {am}
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-navy/60">
                      <span>Capacity: {room.capacity} guest(s)</span>
                      {room.reviewCount > 0 && (
                        <span className="flex items-center gap-1">
                          <StarRating rating={room.averageRating} /> ({room.reviewCount})
                        </span>
                      )}
                    </div>
                    <div className="mt-auto pt-4">
                      <div className="flex items-center justify-between gap-2 border-t border-navy/10 pt-4">
                        <div className="min-w-0">
                          <span className="text-base font-bold text-navy sm:text-lg">
                            {formatCurrency(getAdjustedPrice(room.nightlyPrice))}
                          </span>
                          <span className="text-xs text-navy/60"> / night</span>
                        </div>
                        <Link to={detailUrl} className="btn-primary shrink-0 py-2 text-xs sm:text-sm">
                          View & Book
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
