import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Flame, Leaf, MapPin, Minus, Plus, Search, ShoppingBag } from 'lucide-react';
import { categoriesApi, foodsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLocationPricing } from '../context/LocationContext';
import { groupLocationsByRegion } from '../utils/locations';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import { CardSkeleton } from '../components/LoadingSpinner';
import { StarRating } from '../components/StarRating';

const FALLBACK_FOOD_IMG =
  'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80';

export const MenuPage = () => {
  const { isAuthenticated, user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { cart, addItem, updateItem, itemCount } = useCart();
  const {
    locations,
    locationCode,
    selectedLocation,
    setLocationCode,
    taxRate,
    getAdjustedPrice,
  } = useLocationPricing();
  const toast = useToast();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [allFoods, setAllFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    let active = true;
    const loadMenu = async () => {
      try {
        const [cats, items] = await Promise.all([
          categoriesApi.getAll(),
          foodsApi.getAll(),
        ]);
        if (!active) return;
        setCategories(cats);
        setAllFoods(items);
      } catch (err) {
        if (active) toast.error(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadMenu();
    return () => {
      active = false;
    };
  }, [toast]);

  const foods = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allFoods.filter((food) => {
      if (selectedCategory !== 'All') {
        const catId = food.category?._id || food.category;
        if (String(catId) !== String(selectedCategory)) return false;
      }
      if (vegOnly && !food.isVegetarian) return false;
      if (query) {
        const matchName = food.name?.toLowerCase().includes(query);
        const matchDesc = food.description?.toLowerCase().includes(query);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [allFoods, selectedCategory, vegOnly, search]);

  const cartQtyMap = useMemo(() => {
    const map = new Map();
    for (const item of cart?.items || []) {
      const id = String(item.foodItem?._id || item.foodItem);
      if (id) map.set(id, Number(item.quantity || 0));
    }
    return map;
  }, [cart]);

  const handleUpdateQty = async (food, nextQty) => {
    setAddingId(food._id);
    try {
      await updateItem(food._id, { quantity: nextQty });
      if (nextQty <= 0) {
        toast.info(`${food.name} removed from cart`);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAddingId(null);
    }
  };

  const handleAddToCart = async (food) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to add items to your dining cart.');
      navigate('/login');
      return;
    }
    setAddingId(food._id);
    try {
      await addItem(food._id, 1);
      toast.success(`${food.name} added to cart`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className={`mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8 ${itemCount > 0 ? 'pb-24 md:pb-10' : ''}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
            The Horizon Kitchen
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-navy sm:text-4xl">
            Culinary Menu
          </h1>
          <p className="mt-1.5 text-sm text-navy/70">
            Pricing for <strong className="text-navy">{selectedLocation.label}</strong> ({selectedLocation.priceNote}) • {taxRate}% GST.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-navy/15 bg-white px-3 py-2">
            <MapPin className="h-4 w-4 shrink-0 text-gold-dark" />
            <select
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
              className="bg-transparent text-sm font-semibold text-navy focus:outline-none"
              aria-label="Select dining location"
            >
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
          {!isAdmin && (
            <button
              type="button"
              onClick={() => navigate('/cart')}
              className="btn-gold hidden sm:inline-flex"
            >
              <ShoppingBag className="h-4 w-4" /> View Cart ({itemCount})
            </button>
          )}
        </div>
      </div>

      {/* Category Cards / Filter Bar */}
      <div className="mt-6 flex flex-col gap-3.5 sm:mt-8 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar -mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 md:flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              selectedCategory === 'All'
                ? 'bg-navy text-gold'
                : 'border border-navy/15 bg-white text-navy/75 hover:border-navy'
            }`}
          >
            All Courses
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => setSelectedCategory(cat._id)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                selectedCategory === cat._id
                  ? 'bg-navy text-gold'
                  : 'border border-navy/15 bg-white text-navy/75 hover:border-navy'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative min-w-0 flex-1 sm:w-64">
            <Search className="absolute left-3 top-3 h-4 w-4 text-navy/40 sm:top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes..."
              className="input-field py-2 pl-9"
            />
          </div>
          <button
            type="button"
            onClick={() => setVegOnly(!vegOnly)}
            className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition sm:min-h-[38px] sm:px-3.5 ${
              vegOnly
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : 'border-navy/15 bg-white text-navy/70'
            }`}
          >
            <Leaf className="h-3.5 w-3.5" /> Veg Only
          </button>
        </div>
      </div>

      {/* Food Grid */}
      <div className="mt-6 sm:mt-8">
        {loading ? (
          <CardSkeleton count={6} />
        ) : foods.length === 0 ? (
          <div className="card-surface p-8 text-center sm:p-12">
            <p className="font-serif text-xl font-semibold text-navy">No matching dishes found</p>
            <p className="mt-1 text-sm text-navy/60">Try clearing your filters or search query.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {foods.map((food) => (
              <div key={food._id} className="card-surface flex flex-col overflow-hidden">
                <div className="relative h-44 overflow-hidden bg-sand/60 sm:h-48">
                  <img
                    src={food.image || FALLBACK_FOOD_IMG}
                    alt={food.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_FOOD_IMG;
                    }}
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  {!food.isAvailable && (
                    <div className="absolute inset-0 flex items-center justify-center bg-navy/70">
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-navy">
                        Currently Sold Out
                      </span>
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-navy backdrop-blur">
                    {food.category?.name}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">{food.name}</h2>
                    <span
                      className={`mt-1 h-3 w-3 shrink-0 rounded-full border-2 ${
                        food.isVegetarian
                          ? 'border-emerald-700 bg-emerald-500'
                          : 'border-rose-700 bg-rose-500'
                      }`}
                      title={food.isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
                    />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-navy/70">{food.description}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-navy/60">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-gold-dark" /> {food.preparationTimeMinutes} min
                    </span>
                    {food.spiceLevel && food.spiceLevel !== 'None' && (
                      <span className="inline-flex items-center gap-1">
                        <Flame className="h-3.5 w-3.5 text-orange-500" /> {food.spiceLevel}
                      </span>
                    )}
                    {food.reviewCount > 0 && <StarRating rating={food.averageRating} />}
                  </div>

                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between gap-2 border-t border-navy/10 pt-4">
                      <span className="text-base font-bold text-navy sm:text-lg">
                        {formatCurrency(getAdjustedPrice(food.price))}
                      </span>
                      {isAdmin ? (
                        <span className="rounded-lg bg-sand px-3 py-1.5 text-xs font-semibold text-navy/60">
                          Admin View Only
                        </span>
                      ) : (cartQtyMap.get(String(food._id)) || 0) > 0 ? (
                        <div className="inline-flex shrink-0 items-center overflow-hidden rounded-lg bg-navy text-white shadow-sm">
                          <button
                            type="button"
                            disabled={addingId === food._id}
                            onClick={() =>
                              handleUpdateQty(food, (cartQtyMap.get(String(food._id)) || 1) - 1)
                            }
                            aria-label={`Decrease quantity of ${food.name}`}
                            className="flex h-9 w-9 items-center justify-center transition hover:bg-navy-light disabled:opacity-50"
                          >
                            <Minus className="h-3.5 w-3.5 text-gold" />
                          </button>
                          <span className="min-w-[30px] text-center text-sm font-bold">
                            {cartQtyMap.get(String(food._id))}
                          </span>
                          <button
                            type="button"
                            disabled={addingId === food._id}
                            onClick={() =>
                              handleUpdateQty(food, (cartQtyMap.get(String(food._id)) || 0) + 1)
                            }
                            aria-label={`Increase quantity of ${food.name}`}
                            className="flex h-9 w-9 items-center justify-center transition hover:bg-navy-light disabled:opacity-50"
                          >
                            <Plus className="h-3.5 w-3.5 text-gold" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!food.isAvailable || addingId === food._id}
                          onClick={() => handleAddToCart(food)}
                          className="btn-primary shrink-0 py-2 text-xs sm:text-sm"
                        >
                          <Plus className="h-4 w-4" />
                          {addingId === food._id ? 'Adding...' : 'Add to Cart'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mobile Floating Cart Bar */}
      {!isAdmin && itemCount > 0 && (
        <div className="fixed inset-x-3 bottom-3 z-30 md:hidden">
          <button
            type="button"
            onClick={() => navigate('/cart')}
            className="flex w-full items-center justify-between rounded-2xl bg-navy px-5 py-3.5 text-sm font-semibold text-white shadow-2xl active:scale-[0.99]"
          >
            <span className="flex items-center gap-2.5">
              <span className="flex h-6 min-w-[24px] items-center justify-center rounded-full bg-gold px-1.5 text-xs font-bold text-navy">
                {itemCount}
              </span>
              <span>{itemCount === 1 ? '1 item' : `${itemCount} items`} in cart</span>
            </span>
            <span className="flex items-center gap-1.5 text-gold">
              <ShoppingBag className="h-4 w-4" /> View Cart
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
