import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BedDouble, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { roomServicesApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';
import { StatusBadge } from '../StatusBadge';

const POLL_INTERVAL_MS = 10000;

const STATUS_META = {
  free: {
    label: 'Free',
    dbValue: 'available',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    accent: 'border-l-emerald-500',
    hint: 'Available and not occupied',
  },
  in_service: {
    label: 'In Service',
    dbValue: 'occupied',
    dot: 'bg-rose-500',
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
    accent: 'border-l-rose-500',
    hint: 'Occupied or in room service',
  },
  cleaning: {
    label: 'Cleaning',
    dbValue: 'cleaning',
    dot: 'bg-amber-400',
    badge: 'bg-amber-50 text-amber-900 border-amber-200',
    accent: 'border-l-amber-400',
    hint: 'Being cleaned or prepared',
  },
  reserved: {
    label: 'Reserved',
    dbValue: 'reserved',
    dot: 'bg-sky-500',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    accent: 'border-l-sky-500',
    hint: 'Booked for an upcoming guest',
  },
};

const STATUS_OPTIONS = [
  { value: 'available', label: 'Free' },
  { value: 'occupied', label: 'In Service' },
  { value: 'cleaning', label: 'Cleaning' },
  { value: 'reserved', label: 'Reserved' },
];

const FILTERS = [
  { id: 'all', label: 'All Rooms' },
  { id: 'free', label: 'Free' },
  { id: 'in_service', label: 'In Service' },
  { id: 'cleaning', label: 'Cleaning' },
  { id: 'reserved', label: 'Reserved' },
];

const SUMMARY_CARDS = [
  { key: 'total', label: 'Total Rooms', dot: 'bg-navy', tone: 'text-navy' },
  { key: 'free', label: 'Free Rooms', dot: 'bg-emerald-500', tone: 'text-emerald-700' },
  { key: 'inService', label: 'In Service', dot: 'bg-rose-500', tone: 'text-rose-700' },
  { key: 'cleaning', label: 'Cleaning', dot: 'bg-amber-400', tone: 'text-amber-700' },
  { key: 'reserved', label: 'Reserved', dot: 'bg-sky-500', tone: 'text-sky-700' },
];

const RoomStatusBadge = ({ boardStatus }) => {
  const meta = STATUS_META[boardStatus] || STATUS_META.free;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
};

export const RoomServicesPanel = () => {
  const toast = useToast();
  const [board, setBoard] = useState({ summary: null, rooms: [] });
  const [boardLoading, setBoardLoading] = useState(true);
  const [boardError, setBoardError] = useState('');
  const [filter, setFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const requestsRef = useRef(null);

  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);

  const loadBoard = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setRefreshing(true);
      try {
        const data = await roomServicesApi.getRoomBoard();
        setBoard(data);
        setBoardError('');
      } catch (err) {
        if (!silent) toast.error(err.message);
        setBoardError(err.message);
      } finally {
        setBoardLoading(false);
        if (!silent) setRefreshing(false);
      }
    },
    [toast]
  );

  const loadRequests = useCallback(async () => {
    try {
      const data = await roomServicesApi.getAll();
      setRequests(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRequestsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBoard();
    loadRequests();
  }, [loadBoard, loadRequests]);

  // Keep the board live for the staff on duty.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadBoard({ silent: true });
        loadRequests();
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [loadBoard, loadRequests]);

  const rooms = board.rooms || [];
  const summary = board.summary;

  const filteredRooms = useMemo(
    () => (filter === 'all' ? rooms : rooms.filter((r) => r.boardStatus === filter)),
    [rooms, filter]
  );

  const handleStatusChange = async (room, nextStatus) => {
    if (nextStatus === room.status) return;
    setUpdatingId(room._id);
    try {
      const updated = await roomServicesApi.updateRoomStatus(room._id, nextStatus);
      toast.success(`Room ${updated.roomNumber} is now ${STATUS_META[
        Object.keys(STATUS_META).find((k) => STATUS_META[k].dbValue === nextStatus)
      ]?.label || nextStatus}`);
      await loadBoard({ silent: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdate = async (id, payload) => {
    try {
      await roomServicesApi.update(id, payload);
      toast.success('Room service request updated');
      loadRequests();
      loadBoard({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const countFor = (id) => {
    if (id === 'all') return rooms.length;
    return rooms.filter((r) => r.boardStatus === id).length;
  };

  const selectedRoom = rooms.find((r) => r._id === selectedRoomId) || null;
  const visibleRequests = selectedRoom
    ? requests.filter((rs) => String(rs.room?._id || rs.room) === String(selectedRoom._id))
    : requests;

  const selectRoom = (roomId) => {
    setSelectedRoomId(roomId);
    if (roomId) {
      // Bring the staff member to the service requests for the chosen room.
      window.setTimeout(() => {
        requestsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    }
  };

  return (
    <div className="space-y-6">
      {/* Room status board */}
      <div className="card-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-navy sm:text-xl">
              <BedDouble className="h-5 w-5 text-gold-dark" />
              Room Status Board
            </h2>
            <p className="mt-1 text-sm text-navy/60">
              Select a room and update its status. The board refreshes automatically every 10 seconds.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadBoard()}
            disabled={refreshing}
            className="btn-outline py-1.5 px-3 text-xs disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Summary */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {SUMMARY_CARDS.map((card) => (
            <div
              key={card.key}
              className="rounded-xl border border-navy/10 bg-white/70 px-4 py-3"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-navy/55">
                <span className={`h-2 w-2 rounded-full ${card.dot}`} />
                {card.label}
              </div>
              <p className={`mt-1 font-serif text-2xl font-bold ${card.tone}`}>
                {summary ? summary[card.key] ?? 0 : '—'}
              </p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="mt-5 flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-navy bg-navy text-white'
                    : 'border-navy/15 bg-white text-navy/70 hover:border-gold hover:text-navy'
                }`}
              >
                {f.label}
                <span
                  className={`rounded-full px-1.5 text-[10px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-sand text-navy/70'
                  }`}
                >
                  {countFor(f.id)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Rooms grid */}
        {boardLoading ? (
          <p className="mt-6 text-sm text-navy/60">Loading rooms...</p>
        ) : boardError && rooms.length === 0 ? (
          <p className="mt-6 text-sm text-rose-700">Could not load rooms: {boardError}</p>
        ) : filteredRooms.length === 0 ? (
          <p className="mt-6 text-sm text-navy/60">
            {filter === 'all'
              ? 'No rooms found. Add rooms from the Room Management section.'
              : 'No rooms in this status.'}
          </p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredRooms.map((room) => {
              const meta = STATUS_META[room.boardStatus] || STATUS_META.free;
              const isUpdating = updatingId === room._id;
              const isSelected = selectedRoomId === room._id;
              return (
                <div
                  key={room._id}
                  className={`flex flex-col rounded-xl border border-navy/10 border-l-4 bg-white p-4 shadow-sm transition hover:shadow-md ${meta.accent} ${
                    isSelected ? 'ring-2 ring-gold' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-navy/45">
                        Room
                      </p>
                      <p className="font-serif text-2xl font-bold leading-tight text-navy">
                        {room.roomNumber}
                      </p>
                    </div>
                    <RoomStatusBadge boardStatus={room.boardStatus} />
                  </div>

                  <p className="mt-1 text-sm font-semibold text-gold-dark">
                    {room.category} • Floor {room.floor} • {room.capacity} guests
                  </p>
                  <p className="truncate text-xs text-navy/55" title={room.title}>
                    {room.title}
                  </p>

                  <div className="mt-3 space-y-1 border-t border-navy/10 pt-3 text-xs">
                    <p className="text-navy/80">
                      <span className="font-semibold">Guest:</span>{' '}
                      {room.guestName || <span className="text-navy/45">No guest assigned</span>}
                    </p>
                    {room.stay && (
                      <p className="text-navy/55">
                        {room.stay.status === 'Checked-in' ? 'Checked in' : 'Upcoming stay'} •{' '}
                        {formatDate(room.stay.checkIn)} → {formatDate(room.stay.checkOut)}
                      </p>
                    )}
                    {room.openServiceRequests > 0 && (
                      <p className="inline-flex items-center rounded bg-sand px-2 py-0.5 font-semibold text-navy">
                        {room.openServiceRequests} open service request
                        {room.openServiceRequests > 1 ? 's' : ''}
                      </p>
                    )}
                  </div>

                  <label className="mt-4 block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-navy/55">
                      Change Status
                    </span>
                    <select
                      value={meta.dbValue}
                      disabled={isUpdating}
                      onChange={(e) => handleStatusChange(room, e.target.value)}
                      className="input-field py-2 text-sm disabled:opacity-60"
                      aria-label={`Change status for room ${room.roomNumber}`}
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="mt-1 text-[11px] text-navy/45">{meta.hint}</p>

                  <button
                    type="button"
                    onClick={() => selectRoom(isSelected ? '' : room._id)}
                    className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      isSelected
                        ? 'border-navy bg-navy text-white'
                        : 'border-navy/15 bg-white text-navy/75 hover:border-gold hover:text-navy'
                    }`}
                    aria-pressed={isSelected}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Selected • Show All Rooms
                      </>
                    ) : (
                      'Select Room for Service'
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Service requests */}
      <div className="card-surface p-4 sm:p-6" ref={requestsRef}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">
            {selectedRoom
              ? `Room Service Requests — Room ${selectedRoom.roomNumber} (${visibleRequests.length})`
              : `In-House Room Service Requests (${visibleRequests.length})`}
          </h2>
          {selectedRoom && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-navy/55">
                {selectedRoom.guestName ? `Guest: ${selectedRoom.guestName}` : 'No guest assigned'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedRoomId('')}
                className="btn-outline py-1.5 px-3 text-xs"
              >
                <X className="h-3.5 w-3.5" />
                Show All Rooms
              </button>
            </div>
          )}
        </div>
        <div className="mt-3 max-w-xs">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-navy/55">
              Select Room
            </span>
            <select
              value={selectedRoomId}
              onChange={(e) => selectRoom(e.target.value)}
              className="input-field py-2 text-sm"
              aria-label="Select a room to manage its room service"
            >
              <option value="">All Rooms</option>
              {rooms.map((r) => (
                <option key={r._id} value={r._id}>
                  Room {r.roomNumber} — {STATUS_META[r.boardStatus]?.label || 'Free'}
                  {r.guestName ? ` — ${r.guestName}` : ''}
                </option>
              ))}
            </select>
          </label>
        </div>
        {requestsLoading ? (
          <p className="mt-4 text-sm text-navy/60">Loading room service requests...</p>
        ) : visibleRequests.length === 0 ? (
          <p className="mt-4 text-sm text-navy/60">
            {selectedRoom
              ? `No room service requests for Room ${selectedRoom.roomNumber} yet.`
              : 'No room service requests yet.'}
          </p>
        ) : (
          <div className="mt-4 divide-y divide-navy/10">
            {visibleRequests.map((rs) => (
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
    </div>
  );
};
