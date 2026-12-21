import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { tablesApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import { StatusBadge } from '../StatusBadge';
import { Modal } from '../Modal';

export const TablesPanel = () => {
  const toast = useToast();
  const [tables, setTables] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    tableNumber: '',
    capacity: 4,
    location: 'Main Dining',
    status: 'available',
  });

  const loadAll = useCallback(async () => {
    try {
      const [tbls, res] = await Promise.all([
        tablesApi.getAll({ includeInactive: 'true' }),
        tablesApi.getAllBookings(),
      ]);
      setTables(tbls);
      setReservations(res);
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateTable = async (e) => {
    e.preventDefault();
    try {
      await tablesApi.create({ ...form, capacity: Number(form.capacity) });
      toast.success('Table added');
      setModalOpen(false);
      setForm({ tableNumber: '', capacity: 4, location: 'Main Dining', status: 'available' });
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
      toast.success(`Reservation updated to ${status}`);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div className="card-surface p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-navy">Dining Tables ({tables.length})</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" /> Add Table
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {tables.map((t) => (
            <div key={t._id} className="rounded-xl border border-navy/10 bg-cream/60 p-4">
              <div className="flex items-center justify-between">
                <span className="font-serif text-lg font-bold text-navy">{t.tableNumber}</span>
                <StatusBadge status={t.status} />
              </div>
              <p className="mt-1 text-xs text-navy/70">
                {t.location} • {t.capacity} seats
              </p>
              <button
                type="button"
                onClick={() => handleDeleteTable(t._id)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
              >
                <Trash2 className="h-3 w-3" /> Remove
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="card-surface p-6">
        <h2 className="font-serif text-xl font-bold text-navy">Table Reservations</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-navy/10 text-xs uppercase text-navy/55">
                <th className="py-2.5 pr-4">Reservation #</th>
                <th className="py-2.5 px-4">Guest</th>
                <th className="py-2.5 px-4">Table</th>
                <th className="py-2.5 px-4">Date & Time</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {reservations.map((r) => (
                <tr key={r._id}>
                  <td className="py-3 pr-4 font-semibold text-navy">{r.reservationNumber}</td>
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
                  <td className="py-3 pl-4 text-right space-x-1.5">
                    {r.status === 'Confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleReservationStatus(r._id, 'Seated')}
                        className="btn-gold py-1 px-2.5 text-xs"
                      >
                        Seat
                      </button>
                    )}
                    {r.status === 'Seated' && (
                      <button
                        type="button"
                        onClick={() => handleReservationStatus(r._id, 'Completed')}
                        className="btn-primary py-1 px-2.5 text-xs"
                      >
                        Complete
                      </button>
                    )}
                    {['Pending', 'Confirmed'].includes(r.status) && (
                      <button
                        type="button"
                        onClick={() => handleReservationStatus(r._id, 'Cancelled')}
                        className="btn-outline py-1 px-2.5 text-xs text-rose-700"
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
          <input
            type="text"
            required
            placeholder="Table Number (e.g. T-09)"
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
