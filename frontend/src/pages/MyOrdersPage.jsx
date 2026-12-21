import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, RefreshCw, XCircle } from 'lucide-react';
import { ordersApi, paymentsApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { RazorpayModal } from '../components/RazorpayModal';

const PROGRESS_STEPS = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Served'];

export const MyOrdersPage = () => {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentSession, setPaymentSession] = useState(null);
  const [payModalOpen, setPayModalOpen] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      const data = await ordersApi.getMy();
      setOrders(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCancel = async (orderId) => {
    try {
      await ordersApi.updateStatus(orderId, 'Cancelled');
      toast.success('Order cancelled');
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePay = async (orderId) => {
    try {
      const session = await paymentsApi.create({
        referenceType: 'restaurant_order',
        referenceId: orderId,
      });
      setPaymentSession(session);
      setPayModalOpen(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading your dining orders..." />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-navy">My Dining Orders</h1>
          <p className="mt-1 text-sm text-navy/60">
            Track live kitchen status from confirmation to plating.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={loadOrders} className="btn-outline py-2">
            <RefreshCw className="h-4 w-4" /> Refresh Status
          </button>
          <Link to="/menu" className="btn-gold">
            Order Food
          </Link>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="card-surface p-12 text-center">
          <h2 className="font-serif text-2xl font-bold text-navy">No Food Orders Yet</h2>
          <p className="mt-1 text-sm text-navy/60">Explore our culinary menu to place your first order.</p>
          <Link to="/menu" className="btn-primary mt-6">
            Explore Menu
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const stepIndex = PROGRESS_STEPS.indexOf(ord.status);
            return (
              <div key={ord._id} className="card-surface p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-navy">{ord.orderNumber}</span>
                      <StatusBadge status={ord.status} />
                      <StatusBadge status={ord.paymentStatus} />
                      <span className="rounded bg-sand px-2 py-0.5 text-[11px] font-semibold uppercase text-navy/70">
                        {ord.orderType.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-navy/55">{formatDateTime(ord.createdAt)}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-navy">{formatCurrency(ord.totalAmount)}</p>
                    <p className="text-[11px] text-navy/55">Incl. GST ({ord.taxRate}%)</p>
                  </div>
                </div>

                {/* Progress Tracker */}
                {ord.status !== 'Cancelled' && (
                  <div className="mt-5 grid grid-cols-5 gap-2">
                    {PROGRESS_STEPS.map((st, idx) => {
                      const done = idx <= stepIndex;
                      return (
                        <div key={st} className="text-center">
                          <div
                            className={`h-1.5 rounded-full ${
                              done ? 'bg-gold' : 'bg-navy/10'
                            }`}
                          />
                          <p
                            className={`mt-1.5 text-[11px] font-semibold ${
                              done ? 'text-navy' : 'text-navy/40'
                            }`}
                          >
                            {st}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <ul className="mt-5 divide-y divide-navy/10 border-t border-navy/10 text-sm">
                  {ord.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between py-2">
                      <span className="text-navy/85">
                        {item.quantity} × {item.name}
                      </span>
                      <span className="font-semibold text-navy">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  {ord.paymentStatus === 'Unpaid' && ord.status !== 'Cancelled' && (
                    <button
                      type="button"
                      onClick={() => handlePay(ord._id)}
                      className="btn-primary py-1.5 text-xs"
                    >
                      <CreditCard className="h-3.5 w-3.5 text-gold" /> Pay with Razorpay
                    </button>
                  )}
                  {['Pending', 'Confirmed'].includes(ord.status) && (
                    <button
                      type="button"
                      onClick={() => handleCancel(ord._id)}
                      className="btn-outline py-1.5 text-xs border-rose-200 text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel Order
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RazorpayModal
        isOpen={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        paymentSession={paymentSession}
        description="Grand Horizon Restaurant Bill"
        onPaymentSuccess={loadOrders}
      />
    </div>
  );
};
