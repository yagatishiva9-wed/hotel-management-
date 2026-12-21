import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Flame, Leaf, Plus, Search, ShoppingBag } from 'lucide-react';
import { categoriesApi, foodsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import { CardSkeleton } from '../components/LoadingSpinner';
import { StarRating } from '../components/StarRating';

const FALLBACK_FOOD_IMG =
  'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80';

export const MenuPage = () => {
  const { isAuthenticated } = useAuth();
  const { addItem, itemCount } = useCart();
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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
            The Horizon Kitchen
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-navy sm:text-4xl">
            Culinary Menu
          </h1>
          <p className="mt-2 text-sm text-navy/70">
            Order for dine-in, takeaway, or direct delivery to your checked-in suite.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/cart')}
          className="btn-gold"
        >
          <ShoppingBag className="h-4 w-4" /> View Cart ({itemCount})
        </button>
      </div>

      {/* Category Cards / Filter Bar */}
      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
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
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                selectedCategory === cat._id
                  ? 'bg-navy text-gold'
                  : 'border border-navy/15 bg-white text-navy/75 hover:border-navy'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-navy/40" />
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
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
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
      <div className="mt-8">
        {loading ? (
          <CardSkeleton count={6} />
        ) : foods.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <p className="font-serif text-xl font-semibold text-navy">No matching dishes found</p>
            <p className="mt-1 text-sm text-navy/60">Try clearing your filters or search query.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {foods.map((food) => (
              <div key={food._id} className="card-surface overflow-hidden flex flex-col">
                <div className="relative h-48 overflow-hidden bg-sand/60">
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

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-serif text-xl font-bold text-navy">{food.name}</h2>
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

                  <div className="mt-auto flex items-center justify-between border-t border-navy/10 pt-4 mt-5">
                    <span className="text-lg font-bold text-navy">
                      {formatCurrency(food.price)}
                    </span>
                    <button
                      type="button"
                      disabled={!food.isAvailable || addingId === food._id}
                      onClick={() => handleAddToCart(food)}
                      className="btn-primary py-2"
                    >
                      <Plus className="h-4 w-4" />
                      {addingId === food._id ? 'Adding...' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
