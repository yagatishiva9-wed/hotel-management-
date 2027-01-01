import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { foodsApi, reviewsApi, roomsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StarRating } from '../components/StarRating';
import { formatDate } from '../utils/formatters';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { CustomSelect } from '../components/CustomSelect';

export const ReviewsPage = () => {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [reviews, setReviews] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [foods, setFoods] = useState([]);
  const [filterType, setFilterType] = useState('all');
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    targetType: 'room',
    roomId: '',
    foodItemId: '',
    rating: 5,
    title: '',
    comment: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [rev, rms, fds] = await Promise.all([
        reviewsApi.getAll(filterType !== 'all' ? { targetType: filterType } : {}),
        roomsApi.getAll(),
        foodsApi.getAll(),
      ]);
      const sortedReviews = [...rev].sort(
        (a, b) => (b.rating - a.rating) || (new Date(b.createdAt) - new Date(a.createdAt))
      );
      setReviews(sortedReviews);
      setRooms(rms);
      setFoods(fds);
      setForm((prev) => ({
        ...prev,
        roomId: prev.roomId || rms[0]?._id || '',
        foodItemId: prev.foodItemId || fds[0]?._id || '',
      }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterType, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in to post a review.');
      return navigate('/login');
    }
    setSubmitting(true);
    try {
      await reviewsApi.create({
        targetType: form.targetType,
        roomId: form.targetType === 'room' ? form.roomId : undefined,
        foodItemId: form.targetType === 'food' ? form.foodItemId : undefined,
        rating: form.rating,
        title: form.title,
        comment: form.comment,
      });
      toast.success('Thank you! Your review has been published.');
      setForm((prev) => ({ ...prev, title: '', comment: '', rating: 5 }));
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading guest reviews..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
            Guest Feedback
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-navy sm:text-4xl">
            Ratings & Reviews
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {['all', 'room', 'food'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition sm:px-4 sm:text-sm ${
                filterType === t
                  ? 'bg-navy text-gold'
                  : 'border border-navy/15 bg-white text-navy/75'
              }`}
            >
              {t === 'all' ? 'All Reviews' : `${t} Reviews`}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-3">
        {/* Submit Form */}
        <form onSubmit={handleSubmit} className="card-surface h-fit space-y-4 p-4 sm:p-6">
          <h2 className="font-serif text-xl font-bold text-navy">Share Your Experience</h2>

          <div className="min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              Review Category
            </label>
            <CustomSelect
              value={form.targetType}
              onChange={(val) => setForm({ ...form, targetType: val })}
              options={[
                { value: 'room', label: 'Suite / Room Stay' },
                { value: 'food', label: 'Restaurant Dish' },
              ]}
              sheetTitle="Select Review Category"
              ariaLabel="Review Category"
            />
          </div>

          {form.targetType === 'room' ? (
            <div className="min-w-0">
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Select Room
              </label>
              <CustomSelect
                value={form.roomId}
                onChange={(val) => setForm({ ...form, roomId: val })}
                options={rooms.map((r) => ({
                  value: r._id,
                  label: `Room ${r.roomNumber} — ${r.title}`,
                }))}
                placeholder="Select a room"
                sheetTitle="Select Room"
                ariaLabel="Select Room"
              />
            </div>
          ) : (
            <div className="min-w-0">
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Select Dish
              </label>
              <CustomSelect
                value={form.foodItemId}
                onChange={(val) => setForm({ ...form, foodItemId: val })}
                options={foods.map((f) => ({
                  value: f._id,
                  label: f.name,
                }))}
                placeholder="Select a dish"
                sheetTitle="Select Dish"
                ariaLabel="Select Dish"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60 mb-1">
              Rating
            </label>
            <StarRating
              rating={form.rating}
              interactive
              size="lg"
              onChange={(r) => setForm({ ...form, rating: r })}
            />
          </div>

          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Headline (optional)"
            className="input-field"
          />

          <textarea
            rows={4}
            required
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
            placeholder="Tell us what stood out..."
            className="input-field"
          />

          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting ? 'Publishing...' : 'Publish Review'}
          </button>
        </form>

        {/* Review List */}
        <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2 h-fit">
          {reviews.map((rev) => (
            <div key={rev._id} className="card-surface p-5 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="max-w-full truncate rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-semibold uppercase text-gold-dark">
                    {rev.targetType === 'room'
                      ? `${rev.room?.title || 'Room'} (#${rev.room?.roomNumber || ''})`
                      : rev.foodItem?.name || 'Dining'}
                  </span>
                  <span className="text-xs text-navy/50">{formatDate(rev.createdAt)}</span>
                </div>
                <div className="mt-3">
                  <StarRating rating={rev.rating} />
                </div>
                {rev.title && (
                  <h3 className="mt-2 font-serif text-lg font-bold text-navy">{rev.title}</h3>
                )}
                <p className="mt-1.5 text-sm text-navy/75 leading-relaxed">{rev.comment}</p>
              </div>
              <p className="mt-4 border-t border-navy/10 pt-3 text-xs font-semibold text-navy/60">
                — {rev.user?.name || 'Guest'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
