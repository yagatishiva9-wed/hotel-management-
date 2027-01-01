import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Star,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { restaurantsApi, tablesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLocationPricing } from '../context/LocationContext';
import { groupLocationsByRegion } from '../utils/locations';
import { useToast } from '../context/ToastContext';
import {
  addDaysToISODate,
  formatDate,
  getTodayLocalISO,
} from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { LocationSelect } from '../components/LocationSelect';
import { DatePickerInput } from '../components/DatePickerInput';
import { TimeSlotSelect } from '../components/TimeSlotSelect';
import { GuestSelect } from '../components/GuestSelect';
import { RestaurantSelect } from '../components/RestaurantSelect';

const TIME_SLOTS = ['12:30', '13:30', '18:30', '19:30', '20:30', '21:30'];

export const TableReservationPage = () => {
  const { isAuthenticated, user } = useAuth();
  const {
    locations,
    locationCode,
    hasSelectedLocation,
    selectedLocation,
    setLocationCode,
  } = useLocationPricing();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const todayISO = getTodayLocalISO();
  const defaultDate = addDaysToISODate(todayISO, 1);

  const [restaurants, setRestaurants] = useState([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const carouselRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateCarouselArrows = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    updateCarouselArrows();
    const ro = new ResizeObserver(updateCarouselArrows);
    ro.observe(el);
    return () => ro.disconnect();
  }, [restaurants, updateCarouselArrows]);

  const scrollRestaurants = (direction) => {
    const el = carouselRef.current;
    if (!el) return;
    const distance = Math.max(240, Math.round(el.clientWidth * 0.8));
    el.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };
  const [selectedRestaurantId, setSelectedRestaurantId] = useState('');

  const [date, setDate] = useState(defaultDate);
  const [timeSlot, setTimeSlot] = useState('19:30');
  const [partySize, setPartySize] = useState(2);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestPhone, setGuestPhone] = useState(user?.phone || '');
  const [specialRequests, setSpecialRequests] = useState('');

  const [tables, setTables] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const loadRestaurants = useCallback(async () => {
    setLoadingRestaurants(true);
    try {
      const data = await restaurantsApi.getAll();
      setRestaurants(data);
      const queryParam = searchParams.get('restaurant');
      if (queryParam) {
        const matched = data.find(
          (r) => r._id === queryParam || r.slug === queryParam
        );
        if (matched) {
          setSelectedRestaurantId(matched._id);
          return;
        }
      }
      if (data.length > 0) {
        setSelectedRestaurantId((prev) => prev || data[0]._id);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingRestaurants(false);
    }
  }, [searchParams, toast]);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  const selectedRestaurant = useMemo(
    () => restaurants.find((r) => r._id === selectedRestaurantId) || null,
    [restaurants, selectedRestaurantId]
  );

  const loadTables = useCallback(async () => {
    if (!date) return;
    try {
      const params = { date, timeSlot, partySize };
      if (selectedRestaurantId) {
        params.restaurantId = selectedRestaurantId;
      }
      const data = await tablesApi.getAll(params);
      setTables(data);
    } catch (err) {
      toast.error(err.message);
    }
  }, [date, timeSlot, partySize, selectedRestaurantId, toast]);

  const loadMyBookings = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await tablesApi.getMyBookings();
      setMyBookings(data);
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!loadingRestaurants) {
      loadTables();
    }
  }, [loadTables, loadingRestaurants]);

  useEffect(() => {
    loadMyBookings();
    if (user) {
      setGuestName((prev) => prev || user.name);
      setGuestPhone((prev) => prev || user.phone || '');
    }
  }, [loadMyBookings, user]);

  const handleSelectRestaurant = (restaurant) => {
    setSelectedRestaurantId(restaurant._id);
    setSelectedTableId('');
    setSearchParams({ restaurant: restaurant.slug || restaurant._id });
  };

  const handleDateChange = (val) => {
    if (val && val < todayISO) {
      toast.error('Please select today or a future date.');
      setDate(todayISO);
      return;
    }
    setDate(val);
    setSelectedTableId('');
  };

  const handleBookTable = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in to reserve a table.');
      return navigate('/login');
    }
    if (!hasSelectedLocation) {
      toast.error('Please select a location before reserving a table.');
      return;
    }
    if (!date || date < todayISO) {
      toast.error('Reservation date must be today or a future date.');
      return;
    }
    if (restaurants.length > 0 && !selectedRestaurantId) {
      toast.error('Please select a restaurant first.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await tablesApi.book({
        location: locationCode,
        restaurantId: selectedRestaurantId || undefined,
        tableId: selectedTableId || undefined,
        reservationDate: date,
        timeSlot,
        partySize,
        guestName,
        guestPhone,
        specialRequests,
      });
      toast.success(
        `Table ${created.table?.tableNumber} reserved at ${
          created.restaurant?.name || selectedRestaurant?.name || 'our restaurant'
        } (${created.reservationNumber})!`
      );
      setSpecialRequests('');
      setSelectedTableId('');
      loadTables();
      loadMyBookings();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await tablesApi.updateBookingStatus(id, 'Cancelled');
      toast.success('Reservation cancelled and table released');
      loadTables();
      loadMyBookings();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loadingRestaurants) {
    return <LoadingSpinner fullScreen label="Loading restaurants..." />;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
            Fine Dining Concierge
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-navy sm:text-4xl">
            Choose a Restaurant &amp; Reserve a Table
          </h1>
          <p className="mt-1.5 text-sm text-navy/70">
            Select your city first, then pick a signature restaurant and reserve today or a future date.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-navy/15 bg-white px-3 py-2">
          <MapPin className="h-4 w-4 shrink-0 text-gold-dark" />
          <select
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
            className="bg-transparent text-sm font-semibold text-navy focus:outline-none"
            aria-label="Select reservation location"
          >
            <option value="">Select Location First</option>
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
      </div>

      {!hasSelectedLocation && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          Please select a location above before reserving a table in any restaurant.
        </div>
      )}

      {/* Restaurant Selector Carousel (Mobile/Tablet) & Grid (Desktop) */}
      {restaurants.length > 0 && (
        <section className="relative mt-6 sm:mt-8" aria-label="Select a restaurant">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollRestaurants(-1)}
              aria-label="Scroll restaurants left"
              className="absolute -left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-navy/15 bg-white text-navy shadow-lg transition hover:bg-sand active:scale-95 lg:hidden"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          {canScrollRight && (
            <button
              type="button"
              onClick={() => scrollRestaurants(1)}
              aria-label="Scroll restaurants right"
              className="absolute -right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-navy/15 bg-white text-navy shadow-lg transition hover:bg-sand active:scale-95 lg:hidden"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}

          <div
            ref={carouselRef}
            onScroll={updateCarouselArrows}
            className="no-scrollbar -mx-1 flex flex-nowrap gap-3.5 overflow-x-auto px-1 py-2 snap-x snap-mandatory lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:p-0"
          >
            {restaurants.map((rest) => {
              const isSelected = rest._id === selectedRestaurantId;
              return (
                <button
                  key={rest._id}
                  type="button"
                  onClick={() => handleSelectRestaurant(rest)}
                  className={`group flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border text-left transition sm:w-[46%] sm:max-w-none lg:w-auto lg:shrink ${
                    isSelected
                      ? 'border-gold bg-white shadow-lg ring-2 ring-gold'
                      : 'border-navy/10 bg-white hover:border-navy/30 hover:shadow-md'
                  }`}
                >
                  <div className="relative h-36 w-full overflow-hidden bg-sand">
                    <img
                      src={
                        rest.image ||
                        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80'
                      }
                      alt={rest.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-navy/85 px-2.5 py-0.5 text-[10px] font-semibold text-gold backdrop-blur">
                      {rest.priceRange}
                    </span>
                    {isSelected && (
                      <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold text-navy shadow">
                        <CheckCircle2 className="h-3 w-3" /> Selected
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-serif text-base font-bold text-navy">
                        {rest.name}
                      </h2>
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-gold-dark">
                        <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                        {Number(rest.rating || 4.7).toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-gold-dark">
                      {rest.cuisine}
                    </p>
                    <p className="mt-1.5 line-clamp-2 text-xs text-navy/70">
                      {rest.description}
                    </p>
                    <div className="mt-auto space-y-1 pt-3 text-[11px] text-navy/60">
                      <p className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0 text-gold-dark" />
                        <span className="truncate">{rest.location}</span>
                      </p>
                      <p className="flex items-center gap-1">
                        <Clock className="h-3 w-3 shrink-0 text-gold-dark" />
                        <span>{rest.openingHours}</span>
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Selected Restaurant Banner + Form & Table Picker */}
      {selectedRestaurant && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-sand/60 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-gold">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-dark">
                Reserving at
              </p>
              <p className="font-serif text-lg font-bold text-navy">
                {selectedRestaurant.name}{' '}
                <span className="font-sans text-xs font-medium text-navy/60">
                  • {selectedRestaurant.location}
                </span>
              </p>
            </div>
          </div>
          {selectedRestaurant.specialties?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedRestaurant.specialties.slice(0, 3).map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-navy/10 bg-white px-2.5 py-0.5 text-[11px] font-medium text-navy/80"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-3">
        {/* Form */}
        <form onSubmit={handleBookTable} className="card-surface h-fit w-full min-w-0 space-y-4 p-4 sm:p-6">
          <h2 className="font-serif text-xl font-bold text-navy">Reservation Details</h2>

          <div className="min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              Location (Required)
            </label>
            <LocationSelect
              locations={locations}
              value={locationCode}
              onChange={setLocationCode}
              placeholder="Select Location First"
              ariaLabel="Location (Required)"
            />
            {hasSelectedLocation && (
              <p className="mt-1 text-[11px] font-medium text-gold-dark">
                Selected: {selectedLocation.label}
              </p>
            )}
          </div>

          {restaurants.length > 0 && (
            <div className="min-w-0">
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Restaurant
              </label>
              <RestaurantSelect
                restaurants={restaurants}
                value={selectedRestaurantId}
                onChange={handleSelectRestaurant}
                ariaLabel="Restaurant"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              Date (Today or Future)
            </label>
            <DatePickerInput
              value={date}
              min={todayISO}
              onChange={handleDateChange}
              label="Select Reservation Date"
              ariaLabel="Date (Today or Future)"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
            <div className="min-w-0">
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Time Slot
              </label>
              <TimeSlotSelect
                value={timeSlot}
                options={TIME_SLOTS}
                onChange={(val) => {
                  setTimeSlot(val);
                  setSelectedTableId('');
                }}
                ariaLabel="Time Slot"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Party Size
              </label>
              <GuestSelect
                value={partySize}
                options={[1, 2, 3, 4, 5, 6, 7, 8]}
                onChange={(val) => {
                  setPartySize(val);
                  setSelectedTableId('');
                }}
                ariaLabel="Party Size"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              Guest Name
            </label>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Your name"
              required
              className="input-field mt-1"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              Contact Phone
            </label>
            <input
              type="tel"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="+91 98..."
              className="input-field mt-1"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              Special Requests
            </label>
            <textarea
              rows={2}
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="Birthday cake, window seat, allergies..."
              className="input-field mt-1"
            />
          </div>

          {user?.role === 'admin' ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs font-semibold text-amber-800">
              Admin preview mode — table reservation disabled.
            </div>
          ) : !hasSelectedLocation ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs font-semibold text-amber-900">
              Select a location above to unlock table reservation.
            </div>
          ) : (
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting
                ? 'Reserving...'
                : selectedTableId
                ? 'Confirm Selected Table'
                : 'Auto-Assign Best Available Table'}
            </button>
          )}
        </form>

        {/* Table Picker + My Reservations */}
        <div className="min-w-0 space-y-6 sm:space-y-8 lg:col-span-2">
          <div className="card-surface p-4 sm:p-6">
            <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">
              Live Table Availability
              {selectedRestaurant ? ` — ${selectedRestaurant.name}` : ''} ({date} at {timeSlot})
            </h2>
            <p className="mt-1 text-xs text-navy/60">
              Click an available table to select it, or leave unselected for smart auto-assignment.
            </p>
            {tables.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-navy/15 p-8 text-center text-sm text-navy/60">
                No tables match a party of {partySize} at this restaurant. Try adjusting the party size or selecting another restaurant.
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-3 md:grid-cols-3">
                {tables.map((t) => {
                  const available = t.isAvailableForSlot !== false;
                  const isSelected = selectedTableId === t._id;
                  return (
                    <button
                      key={t._id}
                      type="button"
                      disabled={!available}
                      onClick={() => setSelectedTableId(isSelected ? '' : t._id)}
                      className={`rounded-xl border p-3 text-left transition sm:p-4 ${
                        !available
                          ? 'cursor-not-allowed border-navy/10 bg-slate-100 opacity-55'
                          : isSelected
                          ? 'border-gold bg-gold/15 ring-2 ring-gold'
                          : 'border-navy/15 bg-white hover:border-navy'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-serif text-base font-bold text-navy sm:text-lg">
                          {t.tableNumber}
                        </span>
                        <span
                          className={`text-[10px] font-semibold sm:text-[11px] ${
                            available ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {available ? 'Available' : t.status === 'maintenance' ? 'Maintenance' : 'Booked'}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-navy/70 sm:text-xs">
                        <MapPin className="h-3 w-3 shrink-0 text-gold-dark sm:h-3.5 sm:w-3.5" />
                        <span className="truncate">{t.location}</span>
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-navy/70 sm:text-xs">
                        <Users className="h-3 w-3 shrink-0 text-gold-dark sm:h-3.5 sm:w-3.5" /> Up to{' '}
                        {t.capacity}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {isAuthenticated && (
            <div className="card-surface p-4 sm:p-6">
              <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">
                My Table Reservations
              </h2>
              {myBookings.length === 0 ? (
                <p className="mt-3 text-sm text-navy/60">No table reservations yet.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {myBookings.map((b) => (
                    <div
                      key={b._id}
                      className="flex flex-col gap-3 rounded-xl border border-navy/10 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-navy">{b.reservationNumber}</span>
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="mt-1 text-xs font-semibold text-gold-dark">
                          {b.restaurant?.name || 'Grand Horizon Dining'}
                        </p>
                        <p className="mt-0.5 text-xs text-navy/70">
                          {formatDate(b.reservationDate)} at {b.timeSlot} • Table{' '}
                          {b.table?.tableNumber} ({b.table?.location}) • {b.partySize} guests
                        </p>
                      </div>
                      {['Pending', 'Confirmed'].includes(b.status) && (
                        <button
                          type="button"
                          onClick={() => handleCancel(b._id)}
                          className="btn-outline w-full border-rose-200 py-1.5 text-xs text-rose-700 hover:bg-rose-50 sm:w-auto"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
