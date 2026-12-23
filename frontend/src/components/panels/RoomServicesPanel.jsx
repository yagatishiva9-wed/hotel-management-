import { useCallback, useEffect, useState } from 'react';
import { roomServicesApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { StatusBadge } from '../StatusBadge';

export const RoomServicesPanel = () => {
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRequests = useCallback(async () => {
    try {
      const data = await roomServicesApi.getAll();
      setRequests(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleUpdate = async (id, payload) => {
    try {
      await roomServicesApi.update(id, payload);
      toast.success('Room service request updated');
      loadRequests();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <p className="text-sm text-navy/60">Loading room service requests...</p>;

  return (
    <div className="card-surface p-4 sm:p-6">
      <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">
        In-House Room Service Requests ({requests.length})
      </h2>
      {requests.length === 0 ? (
        <p className="mt-4 text-sm text-navy/60">No room service requests yet.</p>
      ) : (
        <div className="mt-4 divide-y divide-navy/10">
          {requests.map((rs) => (
            <div key={rs._id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-navy">{rs.requestNumber}</span>
                  <StatusBadge status={rs.status} />
                  <span className="rounded bg-sand px-2 py-0.5 text-xs font-semibold capitalize text-navy">
                    Room {rs.room?.roomNumber} • {rs.serviceType.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-1 text-sm text-navy/80">{rs.description}</p>
                <p className="mt-0.5 text-xs text-navy/50">
                  Guest: {rs.user?.name} • {formatDateTime(rs.createdAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                <span className="mr-2 font-semibold text-navy">
                  {rs.chargeAmount > 0 ? formatCurrency(rs.chargeAmount) : 'Complimentary'}
                </span>
                {rs.status === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => handleUpdate(rs._id, { status: 'In Progress' })}
                    className="btn-gold py-1.5 px-3 text-xs"
                  >
                    Start
                  </button>
                )}
                {['Pending', 'In Progress'].includes(rs.status) && (
                  <button
                    type="button"
                    onClick={() => handleUpdate(rs._id, { status: 'Completed' })}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    Complete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
