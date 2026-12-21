import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BellRing, CreditCard, FileText, XCircle } from 'lucide-react';
import { bookingsApi, invoicesApi, paymentsApi, roomServicesApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Modal } from '../components/Modal';
import { RazorpayModal } from '../components/RazorpayModal';

const SERVICE_TYPES = [
  { value: 'housekeeping', label: 'Housekeeping (Complimentary)' },
  { value: 'extra_towels', label: 'Extra Towels & Linens (Complimentary)' },
  { value: 'laundry', label: 'Express Laundry (₹350)' },
  { value: 'maintenance', label: 'Room Maintenance (Complimentary)' },
  { value: 'food_delivery', label: 'In-Room Dining Assistance (₹150)' },
  { value: 'other', label: 'Other Request' },
];

export const MyBookingsPage = () => {
  const toast = useToast();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [roomServices, setRoomServices] = useState([]);
  const [loading, setLoading] = useState(true);

  const [serviceModalBooking, setServiceModalBooking] = useState(null);
  const [serviceForm, setServiceForm] = useState({ serviceType: 'housekeeping', description: '' });
  const [submittingService, setSubmittingService] = useState(false);

  const [paymentSession, setPaymentSession] = useState(null);
  const [payModalOpen, setPayModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bks, rss] = await Promise.all([bookingsApi.getMy(), roomServicesApi.getMy()]);
      setBookings(bks);
      setRoomServices(rss);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancel = async (id) => {
    try {
      await bookingsApi.cancel(id, { cancelReason: 'Cancelled by guest' });
      toast.success('Booking cancelled');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePay = async (referenceType, referenceId) => {
    try {
      const session = await paymentsApi.create({ referenceType, referenceId });
      setPaymentSession(session);
      setPayModalOpen(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCombinedInvoice = async (bookingId) => {
    try {
      const inv = await invoicesApi.generate({
        invoiceType: 'combined',
        referenceId: bookingId,
      });
      toast.success(`Combined bill ${inv.invoiceNumber} generated!`);
      navigate(`/invoices/${inv._id}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRoomServiceSubmit = async (e) => {
    e.preventDefault();
    setSubmittingService(true);
    try {
      await roomServicesApi.create({
        roomBookingId: serviceModalBooking._id,
        serviceType: serviceForm.serviceType,
        description: serviceForm.description,
      });
      toast.success('Room service request submitted to concierge!');
      setServiceModalBooking(null);
      setServiceForm({ serviceType: 'housekeeping', description: '' });
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingService(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading your stays..." />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-navy">My Stays & Room Bookings</h1>
          <p className="mt-1 text-sm text-navy/60">
            Track upcoming reservations, request in-room services, or settle combined stay bills.
          </p>
        </div>
        <Link to="/rooms" className="btn-gold">
          Book Another Suite
        </Link>
      </div>

      {bookings.length === 0 ? (
        <div className="card-surface p-12 text-center">
          <h2 className="font-serif text-2xl font-bold text-navy">No Room Bookings Yet</h2>
          <p className="mt-2 text-sm text-navy/60">
            Discover our Single, Double, Deluxe, and Family suites for your next getaway.
          </p>
          <Link to="/rooms" className="btn-primary mt-6">
            Explore Suites
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="card-surface p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-4">
                  <img
                    src={b.room?.images?.[0] || 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=400&q=80'}
                    alt={b.room?.title}
                    className="h-24 w-28 rounded-xl object-cover hidden sm:block"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-navy">{b.bookingNumber}</span>
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus} />
                    </div>
                    <h2 className="mt-1 font-serif text-xl font-bold text-navy">
                      {b.room?.title} (Room {b.room?.roomNumber})
                    </h2>
                    <p className="mt-1 text-sm text-navy/70">
                      {formatDate(b.checkIn)} → {formatDate(b.checkOut)} • {b.nights} night(s) •{' '}
                      {b.guests} guest(s)
                    </p>
                    {b.specialRequests && (
                      <p className="mt-1 text-xs text-navy/55">Note: {b.specialRequests}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-start gap-2 md:items-end">
                  <p className="text-xl font-bold text-navy">{formatCurrency(b.totalAmount)}</p>
                  <div className="flex flex-wrap gap-2">
                    {b.paymentStatus === 'Unpaid' && b.status !== 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() => handlePay('room_booking', b._id)}
                        className="btn-primary py-1.5 text-xs"
                      >
                        <CreditCard className="h-3.5 w-3.5 text-gold" /> Pay Room Bill
                      </button>
                    )}
                    {b.status === 'Checked-in' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setServiceModalBooking(b)}
                          className="btn-gold py-1.5 text-xs"
                        >
                          <BellRing className="h-3.5 w-3.5" /> Room Service
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCombinedInvoice(b._id)}
                          className="btn-outline py-1.5 text-xs"
                        >
                          <FileText className="h-3.5 w-3.5" /> Combined Bill
                        </button>
                      </>
                    )}
                    {['Pending', 'Confirmed'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => handleCancel(b._id)}
                        className="btn-outline py-1.5 text-xs border-rose-200 text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Room Service Requests */}
      {roomServices.length > 0 && (
        <div className="card-surface p-6">
          <h2 className="font-serif text-xl font-bold text-navy">My Room Service Requests</h2>
          <div className="mt-4 divide-y divide-navy/10">
            {roomServices.map((rs) => (
              <div key={rs._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-navy">{rs.requestNumber}</span>
                    <StatusBadge status={rs.status} />
                    {rs.chargeAmount > 0 && <StatusBadge status={rs.paymentStatus} />}
                  </div>
                  <p className="mt-0.5 text-sm text-navy/75">
                    Room {rs.room?.roomNumber} • <span className="capitalize">{rs.serviceType.replace('_', ' ')}</span>: {rs.description}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-navy">
                    {rs.chargeAmount > 0 ? formatCurrency(rs.chargeAmount) : 'Complimentary'}
                  </span>
                  {rs.chargeAmount > 0 && rs.paymentStatus === 'Unpaid' && rs.status !== 'Cancelled' && (
                    <button
                      type="button"
                      onClick={() => handlePay('room_service', rs._id)}
                      className="btn-primary py-1 text-xs"
                    >
                      Pay
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(serviceModalBooking)}
        onClose={() => setServiceModalBooking(null)}
        title={`Room Service — Room ${serviceModalBooking?.room?.roomNumber || ''}`}
      >
        <form onSubmit={handleRoomServiceSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              Service Category
            </label>
            <select
              value={serviceForm.serviceType}
              onChange={(e) => setServiceForm({ ...serviceForm, serviceType: e.target.value })}
              className="input-field mt-1"
            >
              {SERVICE_TYPES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
              Details
            </label>
            <textarea
              rows={3}
              required
              value={serviceForm.description}
              onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
              placeholder="Describe what you need and preferred timing..."
              className="input-field mt-1"
            />
          </div>
          <button type="submit" disabled={submittingService} className="btn-primary w-full py-2.5">
            {submittingService ? 'Sending Request...' : 'Submit Room Service Request'}
          </button>
        </form>
      </Modal>

      <RazorpayModal
        isOpen={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        paymentSession={paymentSession}
        description="Grand Horizon Stay Settlement"
        onPaymentSuccess={loadData}
      />
    </div>
  );
};
