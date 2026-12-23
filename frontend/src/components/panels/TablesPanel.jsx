import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { restaurantsApi, tablesApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import { StatusBadge } from '../StatusBadge';
import { Modal } from '../Modal';

export const TablesPanel = () => {
  const toast = useToast();
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantFilter, setRestaurantFilter] = useState('all');
  const [tables, setTables] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    restaurantId: '',
    tableNumber: '',
    capacity: 4,
    location: 'Main Dining',
    status: 'available',
  });

  const loadAll = useCallback(async () => {
    try {
      const restParam = restaurantFilter !== 'all' ? { restaurantId: restaurantFilter } : {};
      const [rests, tbls, res] = await Promise.all([
        restaurantsApi.getAll({ includeInactive: 'true' }),
        tablesApi.getAll({ includeInactive: 'true', ...restParam }),
        tablesApi.getAllBookings(restParam),
      ]);
      setRestaurants(rests);
      setTables(tbls);
      setReservations(res);
      setForm((prev) => ({
        ...prev,
        restaurantId: prev.restaurantId || rests[0]?._id || '',
      }));
    } catch (err) {
      toast.error(err.message);
    }
  }, [restaurantFilter, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateTable = async (e) => {
    e.preventDefault();
    try {
      await tablesApi.create({
        ...form,
        capacity: Number(form.capacity),
      });
      toast.success('Table added');
      setModalOpen(false);
      setForm({
        restaurantId: restaurants[0]?._id || '',
        tableNumber: '',
        capacity: 4,
        location: 'Main Dining',
        status: 'available',
      });
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleTableStatusChange = async (id, status) => {
    try {
      await tablesApi.update(id, { status });
      toast.success(`Table marked as ${status}`);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteTable = async (id) => {
    try {
      await tablesApi.remove(id);
      toast.success('Table deleted');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReservationStatus = async (id, status) => {
    try {
      await tablesApi.updateBookingStatus(id, status);
      toast.success(
        status === 'Completed'
          ? 'Reservation completed & table is now available'
          : `Reservation updated to ${status}`
      );
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="card-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">
              Dining Tables ({tables.length})
            </h2>
            <p className="text-xs text-navy/60">
              Filter by restaurant or manually update table availability status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={restaurantFilter}
              onChange={(e) => setRestaurantFilter(e.target.value)}
              className="input-field py-1.5 text-xs"
              aria-label="Filter by restaurant"
            >
              <option value="all">All Restaurants</option>
              {restaurants.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn-primary py-2 text-xs"
            >
              <Plus className="h-4 w-4" /> Add Table
            </button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
          {tables.map((t) => (
            <div key={t._id} className="rounded-xl border border-navy/10 bg-cream/60 p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-serif text-base font-bold text-navy sm:text-lg">
                  {t.tableNumber}
                </span>
                <StatusBadge status={t.status} />
              </div>
              <p className="mt-1 text-xs font-semibold text-gold-dark">
                {t.restaurant?.name || 'Unassigned'}
              </p>
              <p className="mt-0.5 text-xs text-navy/70">
                {t.location} • {t.capacity} seats
              </p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <select
                  value={t.status}
                  onChange={(e) => handleTableStatusChange(t._id, e.target.value)}
                  className="rounded-lg border border-navy/15 bg-white px-2 py-1 text-[11px] font-medium text-navy focus:border-gold focus:outline-none"
                  aria-label={`Status for table ${t.tableNumber}`}
                >
                  <option value="available">Available</option>
                  <option value="reserved">Reserved</option>
                  <option value="occupied">Occupied</option>
                  <option value="maintenance">Maintenance</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleDeleteTable(t._id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3 w-3" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card-surface p-4 sm:p-6">
        <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">Table Reservations</h2>
        <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="whitespace-nowrap border-b border-navy/10 text-xs uppercase text-navy/55">
                <th className="py-2.5 pr-4">Reservation #</th>
                <th className="py-2.5 px-4">Restaurant</th>
                <th className="py-2.5 px-4">Guest</th>
                <th className="py-2.5 px-4">Table</th>
                <th className="py-2.5 px-4">Date &amp; Time</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {reservations.map((r) => (
                <tr key={r._id}>
                  <td className="py-3 pr-4 font-semibold text-navy">{r.reservationNumber}</td>
                  <td className="py-3 px-4 text-xs font-semibold text-gold-dark">
                    {r.restaurant?.name || 'Grand Horizon'}
                  </td>
                  <td className="py-3 px-4">
                    {r.guestName} ({r.partySize}p)
                  </td>
                  <td className="py-3 px-4">
                    {r.table?.tableNumber} ({r.table?.location})
                  </td>
                  <td className="py-3 px-4 text-xs text-navy/70">
                    {formatDate(r.reservationDate)} at {r.timeSlot}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="space-x-1.5 py-3 pl-4 text-right">
                    {r.status === 'Confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleReservationStatus(r._id, 'Seated')}
                        className="btn-gold px-2.5 py-1 text-xs"
                      >
                        Seat
                      </button>
                    )}
                    {r.status === 'Seated' && (
                      <button
                        type="button"
                        onClick={() => handleReservationStatus(r._id, 'Completed')}
                        className="btn-primary px-2.5 py-1 text-xs"
                      >
                        Complete
                      </button>
                    )}
                    {['Pending', 'Confirmed'].includes(r.status) && (
                      <button
                        type="button"
                        onClick={() => handleReservationStatus(r._id, 'Cancelled')}
                        className="btn-outline px-2.5 py-1 text-xs text-rose-700"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Dining Table">
        <form onSubmit={handleCreateTable} className="space-y-4">
          {restaurants.length > 0 && (
            <select
              value={form.restaurantId}
              onChange={(e) => setForm({ ...form, restaurantId: e.target.value })}
              className="input-field"
              required
            >
              {restaurants.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
          <input
            type="text"
            required
            placeholder="Table Number (e.g. SC-05)"
            value={form.tableNumber}
            onChange={(e) => setForm({ ...form, tableNumber: e.target.value })}
            className="input-field"
          />
          <input
            type="number"
            required
            min="1"
            max="20"
            placeholder="Capacity"
            value={form.capacity}
            onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            className="input-field"
          />
          <select
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="input-field"
          >
            {['Main Dining', 'Patio', 'Private Lounge', 'Rooftop'].map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-primary w-full py-2.5">
            Create Table
          </button>
        </form>
      </Modal>
    </div>
  );
};
