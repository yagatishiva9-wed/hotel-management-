import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  Calendar,
  ChefHat,
  ShieldCheck,
  Sparkles,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { roomsApi, foodsApi, reviewsApi } from '../services/api';
import { formatCurrency } from '../utils/formatters';
import { StarRating } from '../components/StarRating';
import { CardSkeleton } from '../components/LoadingSpinner';

export const HomePage = () => {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [foods, setFoods] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const today = new Date();
  const tomorrow = new Date(today.getTime() + 86400000);
  const dayAfter = new Date(today.getTime() + 3 * 86400000);

  const [checkIn, setCheckIn] = useState(tomorrow.toISOString().split('T')[0]);
  const [checkOut, setCheckOut] = useState(dayAfter.toISOString().split('T')[0]);
  const [guests, setGuests] = useState(2);

  useEffect(() => {
    const load = async () => {
      try {
        const [r, f, rev] = await Promise.all([
          roomsApi.getAll(),
          foodsApi.getAll({ availableOnly: 'true' }),
          reviewsApi.getAll(),
        ]);
        setRooms(r.slice(0, 3));
        setFoods(f.slice(0, 4));
        setReviews(rev.slice(0, 3));
      } catch {
        // handled gracefully
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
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

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              <Sparkles className="h-3.5 w-3.5" /> Coastal Luxury & Culinary Excellence
            </span>
            <h1 className="mt-5 font-serif text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
              Sanctuary by the Sea, Crafted for the Senses.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-cream/80 sm:text-lg">
              Experience serene suites, seamless in-room concierge, and heritage fine dining unified in one effortless hospitality platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/rooms" className="btn-gold px-6 py-3">
                Explore Suites <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <UtensilsCrossed className="h-4 w-4 text-gold" /> View Dining Menu
              </Link>
            </div>
          </div>

          {/* Availability Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mt-12 grid gap-4 rounded-2xl border border-white/15 bg-white p-5 text-navy shadow-2xl sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Check-in Date
              </label>
              <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-navy/15 px-3 py-2">
                <Calendar className="h-4 w-4 text-gold-dark" />
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full text-sm font-medium focus:outline-none"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Check-out Date
              </label>
              <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-navy/15 px-3 py-2">
                <Calendar className="h-4 w-4 text-gold-dark" />
                <input
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full text-sm font-medium focus:outline-none"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Guests
              </label>
              <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-navy/15 px-3 py-2">
                <Users className="h-4 w-4 text-gold-dark" />
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full bg-transparent text-sm font-medium focus:outline-none"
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
              <button type="submit" className="btn-primary w-full py-3 justify-center">
                Check Availability
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Pillars */}
      <section className="border-b border-navy/10 bg-sand/50 py-10">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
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
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Accommodations
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-navy">
              Featured Suites & Rooms
            </h2>
          </div>
          <Link to="/rooms" className="btn-outline">
            View All Rooms <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <CardSkeleton count={3} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rooms.map((room) => (
                <div key={room._id} className="card-surface overflow-hidden flex flex-col">
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={room.images?.[0] || 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80'}
                      alt={room.title}
                      className="h-full w-full object-cover transition duration-500 hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-navy/85 px-3 py-1 text-xs font-semibold text-gold backdrop-blur">
                      {room.category}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-xl font-bold text-navy">{room.title}</h3>
                      <span className="text-xs font-semibold text-navy/60">
                        #{room.roomNumber}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-navy/70">{room.description}</p>
                    <div className="mt-3 flex items-center gap-3 text-xs text-navy/60">
                      <span>Up to {room.capacity} guests</span>
                      {room.reviewCount > 0 && <StarRating rating={room.averageRating} />}
                    </div>
                    <div className="mt-auto flex items-center justify-between border-t border-navy/10 pt-4 mt-5">
                      <div>
                        <span className="text-lg font-bold text-navy">
                          {formatCurrency(room.nightlyPrice)}
                        </span>
                        <span className="text-xs text-navy/60"> / night</span>
                      </div>
                      <Link to={`/rooms/${room._id}`} className="btn-primary py-2">
                        View & Book
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Culinary Preview */}
      <section className="bg-sand/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
                The Horizon Kitchen
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-navy">
                Signature Culinary Creations
              </h2>
            </div>
            <div className="flex gap-3">
              <Link to="/reserve-table" className="btn-outline">
                Reserve a Table
              </Link>
              <Link to="/menu" className="btn-gold">
                Full Menu <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {foods.map((food) => (
              <div key={food._id} className="card-surface overflow-hidden flex flex-col">
                <img
                  src={food.image || 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80'}
                  alt={food.name}
                  className="h-44 w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-4">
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
                  <h3 className="mt-1 font-serif text-lg font-bold text-navy">{food.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-navy/70">{food.description}</p>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="font-bold text-navy">{formatCurrency(food.price)}</span>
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
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Guest Impressions
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-navy">
              Words from Our Guests
            </h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {reviews.map((rev) => (
              <div key={rev._id} className="card-surface p-6 flex flex-col justify-between">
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
    </div>
  );
};
