import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, CreditCard, ExternalLink, MapPin, ShieldCheck, Users } from 'lucide-react';
import { HOTEL_LOCATION, NEARBY_PLACES } from '../components/LocationSection';
import { bookingsApi, paymentsApi, reviewsApi, roomsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLocationPricing } from '../context/LocationContext';
import { groupLocationsByRegion } from '../utils/locations';
import { useToast } from '../context/ToastContext';
import {
  addDaysToISODate,
  formatCurrency,
  formatDate,
  getTodayLocalISO,
  splitGst,
} from '../utils/formatters';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StarRating } from '../components/StarRating';
import { StatusBadge } from '../components/StatusBadge';
import { RazorpayModal } from '../components/RazorpayModal';

export const RoomDetailPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const {
    locations,
    locationCode,
    hasSelectedLocation,
    selectedLocation,
    setLocationCode,
    taxRate,
    getAdjustedPrice,
  } = useLocationPricing();
  const toast = useToast();

  const [room, setRoom] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);

  const todayISO = getTodayLocalISO();
  const defaultIn = addDaysToISODate(todayISO, 1);
  const defaultOut = addDaysToISODate(todayISO, 3);

  const paramCheckIn = searchParams.get('checkIn');
  const initialIn = paramCheckIn && paramCheckIn >= todayISO ? paramCheckIn : defaultIn;
  const paramCheckOut = searchParams.get('checkOut');
  const initialOut =
    paramCheckOut && paramCheckOut > initialIn ? paramCheckOut : addDaysToISODate(initialIn, 2);

  const [checkIn, setCheckIn] = useState(initialIn);
  const [checkOut, setCheckOut] = useState(initialOut);

  const minCheckOut = addDaysToISODate(checkIn && checkIn >= todayISO ? checkIn : todayISO, 1);

  const handleCheckInChange = (val) => {
    setCheckIn(val);
    if (val && checkOut <= val) {
      setCheckOut(addDaysToISODate(val, 1));
    }
  };
  const [guests, setGuests] = useState(Number(searchParams.get('guests')) || 1);
  const [couponCode, setCouponCode] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [paymentSession, setPaymentSession] = useState(null);
  const [payModalOpen, setPayModalOpen] = useState(false);

  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [reviewLoading, setReviewLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [roomData, revData] = await Promise.all([
        roomsApi.getById(id),
        reviewsApi.getAll({ targetType: 'room', roomId: id }),
      ]);
      setRoom(roomData);
      setReviews(revData);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const nights = useMemo(() => {
    const d1 = new Date(checkIn);
    const d2 = new Date(checkOut);
    if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 0;
    return Math.max(0, Math.round((d2 - d1) / 86400000));
  }, [checkIn, checkOut]);

  const handleBook = async (payImmediately) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to book a room.');
      navigate('/login');
      return;
    }
    if (!hasSelectedLocation) {
      toast.error('Please select a location before booking a room.');
      return;
    }
    if (checkIn < todayISO) {
      toast.error('Check-in date must be today or a future date.');
      return;
    }
    if (nights < 1) {
      toast.error('Check-out date must be after check-in date.');
      return;
    }
    setSubmitting(true);
    try {
      const booking = await bookingsApi.create({
        roomId: room._id,
        checkIn,
        checkOut,
        guests,
        location: locationCode,
        couponCode,
        specialRequests,
        confirmImmediately: true,
      });
      toast.success(`Booking ${booking.bookingNumber} confirmed!`);

      if (payImmediately) {
        const session = await paymentsApi.create({
          referenceType: 'room_booking',
          referenceId: booking._id,
        });
        setPaymentSession(session);
        setPayModalOpen(true);
      } else {
        navigate('/my-bookings');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in to submit a review.');
      return navigate('/login');
    }
    setReviewLoading(true);
    try {
      await reviewsApi.create({
        targetType: 'room',
        roomId: room._id,
        rating: reviewForm.rating,
        title: reviewForm.title,
        comment: reviewForm.comment,
      });
      toast.success('Thank you for your review!');
      setReviewForm({ rating: 5, title: '', comment: '' });
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReviewLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading suite details..." />;
  if (!room) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="font-serif text-2xl font-bold text-navy">Suite not found</h2>
        <Link to="/rooms" className="btn-primary mt-4">Back to Rooms</Link>
      </div>
    );
  }

  const images =
    room.images?.length > 0
      ? room.images
      : ['https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80'];

  const effectiveNightlyPrice = getAdjustedPrice(room.nightlyPrice);
  const estimatedSubtotal = nights * effectiveNightlyPrice;
  const estimatedTax = (estimatedSubtotal * taxRate) / 100;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <Link to="/rooms" className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy/70 hover:text-navy">
        <ArrowLeft className="h-4 w-4" /> Back to Rooms
      </Link>

      <div className="mt-5 grid gap-6 sm:mt-6 sm:gap-10 lg:grid-cols-3">
        {/* Left: Gallery + Details + Reviews */}
        <div className="space-y-6 sm:space-y-8 lg:col-span-2">
          <div>
            <div className="overflow-hidden rounded-2xl border border-navy/10 bg-white">
              <img
                src={images[activeImg]}
                alt={room.title}
                className="h-56 w-full object-cover sm:h-80 lg:h-[420px]"
              />
            </div>
            {images.length > 1 && (
              <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImg(i)}
                    className={`shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      activeImg === i ? 'border-gold' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={img} alt="" className="h-14 w-20 object-cover sm:h-16 sm:w-24" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface p-4 sm:p-6 lg:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-sand px-3 py-1 text-xs font-semibold text-gold-dark">
                  {room.category} • Room {room.roomNumber} • Floor {room.floor}
                </span>
                <h1 className="mt-2.5 font-serif text-2xl font-bold text-navy sm:mt-3 sm:text-3xl">{room.title}</h1>
              </div>
              <StatusBadge status={room.status} />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-5 text-sm text-navy/70">
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-gold-dark" /> Up to {room.capacity} Guests
              </span>
              {room.reviewCount > 0 && (
                <span className="flex items-center gap-1.5">
                  <StarRating rating={room.averageRating} /> ({room.reviewCount} reviews)
                </span>
              )}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-navy/80">{room.description}</p>

            <h3 className="mt-7 font-serif text-lg font-semibold text-navy">Suite Amenities</h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {room.amenities?.map((am) => (
                <div key={am} className="flex items-center gap-2 text-sm text-navy/80">
                  <Check className="h-4 w-4 text-gold-dark" />
                  <span>{am}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Hotel Location & Nearby Highlights */}
          <div className="card-surface p-4 sm:p-6 lg:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-bold text-navy sm:text-2xl">
                  Location &amp; Nearby Highlights
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-navy/70">
                  <MapPin className="h-4 w-4 shrink-0 text-gold-dark" />
                  <span>{HOTEL_LOCATION.fullAddress}</span>
                </p>
              </div>
              <a
                href={HOTEL_LOCATION.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-gold-dark hover:underline"
              >
                Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {NEARBY_PLACES.slice(0, 4).map((place) => (
                <div
                  key={place.name}
                  className="flex items-center justify-between gap-3 rounded-xl border border-navy/10 bg-cream/60 px-3.5 py-2.5 text-sm"
                >
                  <span className="truncate font-medium text-navy">{place.name}</span>
                  <span className="shrink-0 text-xs font-semibold text-gold-dark">
                    {place.distance} • {place.travelTime}
                  </span>
                </div>
              ))}
            </div>
            <Link
              to="/about#location"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-gold-dark hover:underline"
            >
              View interactive map &amp; all nearby places →
            </Link>
          </div>

          {/* Reviews Section */}
          <div className="card-surface p-4 sm:p-6 lg:p-8">
            <h2 className="font-serif text-2xl font-bold text-navy">Guest Reviews</h2>
            <div className="mt-4 space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-navy/60">No reviews yet. Be the first to review this suite.</p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev._id} className="rounded-xl border border-navy/10 bg-cream/60 p-4">
                    <div className="flex items-center justify-between">
                      <StarRating rating={rev.rating} />
                      <span className="text-xs text-navy/50">{formatDate(rev.createdAt)}</span>
                    </div>
                    {rev.title && <h4 className="mt-2 font-semibold text-navy">{rev.title}</h4>}
                    <p className="mt-1 text-sm text-navy/75">{rev.comment}</p>
                    <p className="mt-2 text-xs font-medium text-navy/60">— {rev.user?.name}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleReviewSubmit} className="mt-8 border-t border-navy/10 pt-6 space-y-4">
              <h3 className="font-serif text-lg font-semibold text-navy">Leave a Review</h3>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60 mb-1">
                  Your Rating
                </label>
                <StarRating
                  rating={reviewForm.rating}
                  interactive
                  size="lg"
                  onChange={(r) => setReviewForm({ ...reviewForm, rating: r })}
                />
              </div>
              <input
                type="text"
                value={reviewForm.title}
                onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                placeholder="Review headline (optional)"
                className="input-field"
              />
              <textarea
                rows={3}
                required
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                placeholder="Share your experience of this suite..."
                className="input-field"
              />
              <button type="submit" disabled={reviewLoading} className="btn-outline">
                {reviewLoading ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </div>

        {/* Right: Booking Widget */}
        <div>
          <div className="card-surface p-4 sm:p-6 lg:sticky lg:top-24">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-navy/10 pb-4">
              <div>
                <span className="text-2xl font-bold text-navy">
                  {formatCurrency(effectiveNightlyPrice)}
                </span>
                <span className="text-xs text-navy/60"> / night</span>
              </div>
              <span className="text-xs font-semibold text-emerald-700">{taxRate}% GST applicable</span>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Location Pricing
              </label>
              <div className="relative mt-1">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-gold-dark" />
                <select
                  value={locationCode}
                  onChange={(e) => setLocationCode(e.target.value)}
                  className="input-field pl-9"
                  required
                >
                  <option value="">Select Location First</option>
                  {groupLocationsByRegion(locations).map((group) => (
                    <optgroup key={group.region} label={group.region}>
                      {group.items.map((loc) => (
                        <option key={loc.code} value={loc.code}>
                          {loc.name} — {loc.priceNote}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                    Check-in
                  </label>
                  <input
                    type="date"
                    min={todayISO}
                    value={checkIn}
                    onChange={(e) => handleCheckInChange(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                    Check-out
                  </label>
                  <input
                    type="date"
                    min={minCheckOut}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                  Guests (Max {room.capacity})
                </label>
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="input-field mt-1"
                >
                  {Array.from({ length: room.capacity }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                  Coupon Code (Try WELCOME10 or STAY500)
                </label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Optional promo code"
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
                  placeholder="Early check-in, extra pillows, airport pickup..."
                  className="input-field mt-1"
                />
              </div>

              {nights > 0 && (() => {
                const gst = splitGst(taxRate, estimatedTax);
                return (
                  <div className="rounded-xl bg-sand/60 p-4 space-y-2 text-sm">
                    <div className="flex justify-between text-navy/75">
                      <span>
                        {formatCurrency(effectiveNightlyPrice)} × {nights} night(s)
                      </span>
                      <span>{formatCurrency(estimatedSubtotal)}</span>
                    </div>
                    <div className="flex justify-between text-navy/75">
                      <span>Estimated CGST ({gst.cgstRate}%)</span>
                      <span>{formatCurrency(gst.cgstAmount)}</span>
                    </div>
                    <div className="flex justify-between text-navy/75">
                      <span>Estimated SGST ({gst.sgstRate}%)</span>
                      <span>{formatCurrency(gst.sgstAmount)}</span>
                    </div>
                    <div className="flex justify-between font-medium text-navy/85">
                      <span>Total GST ({gst.taxRate}%)</span>
                      <span>{formatCurrency(gst.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between border-t border-navy/10 pt-2 font-bold text-navy">
                      <span>Estimated Total</span>
                      <span>{formatCurrency(estimatedSubtotal + estimatedTax)}</span>
                    </div>
                  </div>
                );
              })()}

              {user?.role === 'admin' ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-center text-xs font-semibold text-amber-800">
                  Admin accounts cannot book hotel rooms.
                  <Link to="/admin" className="mt-1 block underline">
                    Go to Admin Dashboard →
                  </Link>
                </div>
              ) : room.status === 'maintenance' ? (
                <div className="rounded-lg bg-rose-50 p-3 text-center text-xs font-semibold text-rose-700">
                  Suite currently under maintenance
                </div>
              ) : !hasSelectedLocation ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-center text-xs font-semibold text-amber-900">
                  Please select a location above to unlock room booking.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={submitting || nights < 1}
                    onClick={() => handleBook(true)}
                    className="btn-primary w-full py-3 justify-center"
                  >
                    <CreditCard className="h-4 w-4 text-gold" />
                    {submitting ? 'Processing...' : 'Book & Pay with Razorpay'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting || nights < 1}
                    onClick={() => handleBook(false)}
                    className="btn-outline w-full py-2.5 justify-center"
                  >
                    Confirm & Pay at Check-in
                  </button>
                </div>
              )}

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-navy/55">
                <ShieldCheck className="h-3.5 w-3.5 text-gold-dark" />
                Overlap-protected atomic reservation • Free cancel up to 24h prior
              </p>
            </div>
          </div>
        </div>
      </div>

      <RazorpayModal
        isOpen={payModalOpen}
        onClose={() => {
          setPayModalOpen(false);
          navigate('/my-bookings');
        }}
        paymentSession={paymentSession}
        description={`Room Booking - ${room.title}`}
        onPaymentSuccess={() => navigate('/my-bookings')}
      />
    </div>
  );
};
