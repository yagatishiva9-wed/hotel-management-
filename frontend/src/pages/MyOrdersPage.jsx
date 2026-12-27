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
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-7 sm:space-y-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-navy sm:text-3xl">My Dining Orders</h1>
          <p className="mt-1 text-sm text-navy/60">
            Track live kitchen status from confirmation to plating.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button type="button" onClick={loadOrders} className="btn-outline py-2 text-xs sm:text-sm">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <Link to="/menu" className="btn-gold py-2 text-xs sm:text-sm">
            Order Food
          </Link>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="card-surface p-8 text-center sm:p-12">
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
              <div key={ord._id} className="card-surface p-4 sm:p-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0">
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

                  <div className="flex items-baseline gap-2 sm:block sm:text-right">
                    <p className="text-lg font-bold text-navy">{formatCurrency(ord.totalAmount)}</p>
                    <p className="text-[11px] text-navy/55">
                      Incl. {ord.taxRate}% GST (CGST {ord.taxRate / 2}% + SGST {ord.taxRate / 2}%)
                    </p>
                  </div>
                </div>

                {/* Progress Tracker */}
                {ord.status !== 'Cancelled' && (
                  <div className="mt-4 grid grid-cols-5 gap-1 sm:mt-5 sm:gap-2">
                    {PROGRESS_STEPS.map((st, idx) => {
                      const done = idx <= stepIndex;
                      return (
                        <div key={st} className="min-w-0 text-center">
                          <div
                            className={`h-1.5 rounded-full ${
                              done ? 'bg-gold' : 'bg-navy/10'
                            }`}
                          />
                          <p
                            className={`mt-1.5 truncate text-[9px] font-semibold sm:text-[11px] ${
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

                <ul className="mt-4 divide-y divide-navy/10 border-t border-navy/10 text-sm sm:mt-5">
                  {ord.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between gap-2 py-2">
                      <span className="text-navy/85">
                        {item.quantity} × {item.name}
                      </span>
                      <span className="shrink-0 font-semibold text-navy">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                  {ord.paymentStatus === 'Unpaid' && ord.status !== 'Cancelled' && (
                    <button
                      type="button"
                      onClick={() => handlePay(ord._id)}
                      className="btn-primary w-full py-2 text-xs sm:w-auto sm:py-1.5"
                    >
                      <CreditCard className="h-3.5 w-3.5 text-gold" /> Pay with Razorpay
                    </button>
                  )}
                  {['Pending', 'Confirmed'].includes(ord.status) && (
                    <button
                      type="button"
                      onClick={() => handleCancel(ord._id)}
                      className="btn-outline w-full border-rose-200 py-2 text-xs text-rose-700 hover:bg-rose-50 sm:w-auto sm:py-1.5"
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
