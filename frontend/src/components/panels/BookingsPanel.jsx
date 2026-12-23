import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { bookingsApi, invoicesApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { StatusBadge } from '../StatusBadge';

export const BookingsPanel = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await bookingsApi.getAll(
        statusFilter !== 'All' ? { status: statusFilter } : {}
      );
      setBookings(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleStatus = async (id, status) => {
    try {
      await bookingsApi.updateStatus(id, { status });
      toast.success(`Booking status updated to ${status}`);
      loadBookings();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleGenerateCombined = async (bookingId) => {
    try {
      const inv = await invoicesApi.generate({
        invoiceType: 'combined',
        referenceId: bookingId,
      });
      toast.success(`Invoice ${inv.invoiceNumber} ready`);
      navigate(`/invoices/${inv._id}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="no-scrollbar -mx-3.5 flex flex-nowrap gap-2 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {['All', 'Pending', 'Confirmed', 'Checked-in', 'Checked-out', 'Cancelled'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              statusFilter === st
                ? 'bg-navy text-gold'
                : 'border border-navy/15 bg-white text-navy/75'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-navy/60">Loading bookings...</p>
      ) : (
        <div className="card-surface overflow-x-auto p-3 sm:p-4">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-navy/10 text-xs uppercase text-navy/55 whitespace-nowrap">
                <th className="py-2.5 pr-4">Booking #</th>
                <th className="py-2.5 px-4">Guest</th>
                <th className="py-2.5 px-4">Room</th>
                <th className="py-2.5 px-4">Dates</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Total</th>
                <th className="py-2.5 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td className="whitespace-nowrap py-3 pr-4 font-semibold text-navy">{b.bookingNumber}</td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-navy">{b.user?.name}</p>
                    <p className="text-xs text-navy/55">{b.user?.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    Room {b.room?.roomNumber} ({b.room?.category})
                  </td>
                  <td className="py-3 px-4 text-xs text-navy/75">
                    {formatDate(b.checkIn)} → {formatDate(b.checkOut)} ({b.nights}n)
                  </td>
                  <td className="py-3 px-4 space-y-1">
                    <StatusBadge status={b.status} />
                    <div>
                      <StatusBadge status={b.paymentStatus} />
                    </div>
                  </td>
                  <td className="py-3 px-4 font-semibold text-navy">
                    {formatCurrency(b.totalAmount)}
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {b.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => handleStatus(b._id, 'Confirmed')}
                          className="btn-primary py-1 px-2.5 text-xs"
                        >
                          Confirm
                        </button>
                      )}
                      {b.status === 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleStatus(b._id, 'Checked-in')}
                          className="btn-gold py-1 px-2.5 text-xs"
                        >
                          Check In
                        </button>
                      )}
                      {b.status === 'Checked-in' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatus(b._id, 'Checked-out')}
                            className="btn-primary py-1 px-2.5 text-xs"
                          >
                            Check Out
                          </button>
                          <button
                            type="button"
                            onClick={() => handleGenerateCombined(b._id)}
                            className="btn-outline py-1 px-2.5 text-xs"
                          >
                            <FileText className="h-3.5 w-3.5" /> Combined Bill
                          </button>
                        </>
                      )}
                      {['Pending', 'Confirmed'].includes(b.status) && (
                        <button
                          type="button"
                          onClick={() => handleStatus(b._id, 'Cancelled')}
                          className="btn-outline py-1 px-2.5 text-xs border-rose-200 text-rose-700 hover:bg-rose-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
