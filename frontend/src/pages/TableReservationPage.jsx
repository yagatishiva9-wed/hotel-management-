import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { tablesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';

const TIME_SLOTS = ['12:30', '13:30', '18:30', '19:30', '20:30', '21:30'];

export const TableReservationPage = () => {
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [date, setDate] = useState(tomorrow);
  const [timeSlot, setTimeSlot] = useState('19:30');
  const [partySize, setPartySize] = useState(2);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestPhone, setGuestPhone] = useState(user?.phone || '');
  const [specialRequests, setSpecialRequests] = useState('');

  const [tables, setTables] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const loadTables = useCallback(async () => {
    try {
      const data = await tablesApi.getAll({ date, timeSlot, partySize });
      setTables(data);
    } catch (err) {
      toast.error(err.message);
    }
  }, [date, timeSlot, partySize, toast]);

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
    loadTables();
  }, [loadTables]);

  useEffect(() => {
    loadMyBookings();
    if (user) {
      setGuestName((prev) => prev || user.name);
      setGuestPhone((prev) => prev || user.phone || '');
    }
  }, [loadMyBookings, user]);

  const handleBookTable = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in to reserve a table.');
      return navigate('/login');
    }
    setSubmitting(true);
    try {
      const created = await tablesApi.book({
        tableId: selectedTableId || undefined,
        reservationDate: date,
        timeSlot,
        partySize,
        guestName,
        guestPhone,
        specialRequests,
      });
      toast.success(`Table ${created.table?.tableNumber} reserved (${created.reservationNumber})!`);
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
      toast.success('Reservation cancelled');
      loadTables();
      loadMyBookings();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
          Fine Dining Concierge
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-navy sm:text-4xl">
          Reserve a Table
        </h1>
        <p className="mt-2 text-sm text-navy/70">
          Choose your preferred seating area—Main Dining, Patio, Rooftop, or Private Lounge.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Form */}
        <form onSubmit={handleBookTable} className="card-surface p-6 space-y-4 h-fit">
          <h2 className="font-serif text-xl font-bold text-navy">Reservation Details</h2>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              Date
            </label>
            <div className="relative mt-1">
              <Calendar className="absolute left-3 top-3 h-4 w-4 text-gold-dark" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="input-field pl-9"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Time Slot
              </label>
              <div className="relative mt-1">
                <Clock className="absolute left-3 top-3 h-4 w-4 text-gold-dark" />
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="input-field pl-9"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Party Size
              </label>
              <div className="relative mt-1">
                <Users className="absolute left-3 top-3 h-4 w-4 text-gold-dark" />
                <select
                  value={partySize}
                  onChange={(e) => setPartySize(Number(e.target.value))}
                  className="input-field pl-9"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>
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

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting
              ? 'Reserving...'
              : selectedTableId
              ? 'Confirm Selected Table'
              : 'Auto-Assign Best Available Table'}
          </button>
        </form>

        {/* Table Picker + My Reservations */}
        <div className="lg:col-span-2 space-y-8">
          <div className="card-surface p-6">
            <h2 className="font-serif text-xl font-bold text-navy">
              Live Table Availability ({date} at {timeSlot})
            </h2>
            <p className="mt-1 text-xs text-navy/60">
              Click an available table to select it, or leave unselected for smart auto-assignment.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {tables.map((t) => {
                const available = t.isAvailableForSlot !== false;
                const isSelected = selectedTableId === t._id;
                return (
                  <button
                    key={t._id}
                    type="button"
                    disabled={!available}
                    onClick={() => setSelectedTableId(isSelected ? '' : t._id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      !available
                        ? 'border-navy/10 bg-slate-100 opacity-55 cursor-not-allowed'
                        : isSelected
                        ? 'border-gold bg-gold/15 ring-2 ring-gold'
                        : 'border-navy/15 bg-white hover:border-navy'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-lg font-bold text-navy">{t.tableNumber}</span>
                      <span
                        className={`text-[11px] font-semibold ${
                          available ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {available ? 'Available' : 'Booked'}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-navy/70">
                      <MapPin className="h-3.5 w-3.5 text-gold-dark" /> {t.location}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-navy/70">
                      <Users className="h-3.5 w-3.5 text-gold-dark" /> Seats up to {t.capacity}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {isAuthenticated && (
            <div className="card-surface p-6">
              <h2 className="font-serif text-xl font-bold text-navy">My Table Reservations</h2>
              {myBookings.length === 0 ? (
                <p className="mt-3 text-sm text-navy/60">No table reservations yet.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {myBookings.map((b) => (
                    <div
                      key={b._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy/10 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-navy">{b.reservationNumber}</span>
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="mt-1 text-xs text-navy/70">
                          {formatDate(b.reservationDate)} at {b.timeSlot} • Table{' '}
                          {b.table?.tableNumber} ({b.table?.location}) • {b.partySize} guests
                        </p>
                      </div>
                      {['Pending', 'Confirmed'].includes(b.status) && (
                        <button
                          type="button"
                          onClick={() => handleCancel(b._id)}
                          className="btn-outline py-1.5 text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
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
