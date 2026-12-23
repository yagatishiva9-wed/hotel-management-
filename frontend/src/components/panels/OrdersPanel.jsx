import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ordersApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { StatusBadge } from '../StatusBadge';

const STATUS_ACTIONS = {
  Pending: ['Confirmed', 'Preparing', 'Cancelled'],
  Confirmed: ['Preparing', 'Cancelled'],
  Preparing: ['Ready'],
  Ready: ['Served'],
  Served: [],
  Cancelled: [],
};

export const OrdersPanel = ({ kitchenMode = false }) => {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    try {
      const data = await ordersApi.getAll(
        statusFilter !== 'All' ? { status: statusFilter } : {}
      );
      setOrders(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      await ordersApi.updateStatus(orderId, nextStatus);
      toast.success(`Order updated to ${nextStatus}`);
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const getAllowedActions = (status) => {
    if (kitchenMode) {
      if (['Pending', 'Confirmed'].includes(status)) return ['Preparing'];
      if (status === 'Preparing') return ['Ready'];
      return [];
    }
    return STATUS_ACTIONS[status] || [];
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar -mx-3.5 flex flex-nowrap gap-2 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {['All', 'Pending', 'Confirmed', 'Preparing', 'Ready', 'Served', 'Cancelled'].map(
            (st) => (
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
            )
          )}
        </div>
        <button type="button" onClick={loadOrders} className="btn-outline shrink-0 py-1.5 text-xs self-start sm:self-auto">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Orders
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-navy/60">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-navy/60 sm:p-10">
          No orders matching the selected filter.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((ord) => {
            const actions = getAllowedActions(ord.status);
            return (
              <div key={ord._id} className="card-surface flex flex-col justify-between p-4 sm:p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-navy">{ord.orderNumber}</span>
                        <StatusBadge status={ord.status} />
                        {!kitchenMode && <StatusBadge status={ord.paymentStatus} />}
                      </div>
                      <p className="mt-1 text-xs text-navy/60">
                        {ord.user?.name} • {ord.orderType.replace('_', ' ')}
                        {ord.table ? ` • Table ${ord.table.tableNumber}` : ''}
                        {ord.roomBooking?.room ? ` • Room ${ord.roomBooking.room.roomNumber}` : ''}
                      </p>
                      <p className="text-[11px] text-navy/45">{formatDateTime(ord.createdAt)}</p>
                    </div>
                    {!kitchenMode && (
                      <span className="font-bold text-navy">{formatCurrency(ord.totalAmount)}</span>
                    )}
                  </div>

                  <ul className="mt-4 space-y-1.5 border-t border-navy/10 pt-3 text-sm">
                    {ord.items.map((item, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span>
                          <strong className="text-navy">{item.quantity}×</strong> {item.name}
                          {item.notes && (
                            <span className="ml-2 text-xs italic text-amber-700">({item.notes})</span>
                          )}
                        </span>
                        {!kitchenMode && (
                          <span className="text-navy/70">
                            {formatCurrency(item.price * item.quantity)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>

                  {ord.specialInstructions && (
                    <p className="mt-3 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                      Kitchen Note: {ord.specialInstructions}
                    </p>
                  )}
                </div>

                {actions.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-navy/10 pt-3">
                    {actions.map((nextSt) => (
                      <button
                        key={nextSt}
                        type="button"
                        onClick={() => handleStatusChange(ord._id, nextSt)}
                        className={
                          nextSt === 'Cancelled'
                            ? 'btn-outline py-1.5 text-xs border-rose-200 text-rose-700 hover:bg-rose-50'
                            : nextSt === 'Ready'
                            ? 'btn-gold py-1.5 text-xs'
                            : 'btn-primary py-1.5 text-xs'
                        }
                      >
                        Mark {nextSt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
