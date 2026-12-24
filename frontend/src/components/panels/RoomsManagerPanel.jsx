import { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, Upload } from 'lucide-react';
import { roomsApi, uploadApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
import { StatusBadge } from '../StatusBadge';
import { Modal } from '../Modal';

const ROOM_STATUS_OPTIONS = [
  { value: 'available', label: 'Free' },
  { value: 'occupied', label: 'In Service' },
  { value: 'cleaning', label: 'Cleaning' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'maintenance', label: 'Maintenance' },
];

export const RoomsManagerPanel = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    roomNumber: '',
    title: '',
    category: 'Double',
    description: '',
    nightlyPrice: '',
    capacity: 2,
    floor: 1,
    amenities: '',
    imageUrl: '',
    status: 'available',
  });

  const loadRooms = useCallback(async () => {
    try {
      const data = await roomsApi.getAll();
      setRooms(data);
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const openModal = (room = null) => {
    setEditingRoom(room);
    setForm(
      room
        ? {
            roomNumber: room.roomNumber,
            title: room.title,
            category: room.category,
            description: room.description,
            nightlyPrice: room.nightlyPrice,
            capacity: room.capacity,
            floor: room.floor,
            amenities: (room.amenities || []).join(', '),
            imageUrl: room.images?.[0] || '',
            status: room.status,
          }
        : {
            roomNumber: '',
            title: '',
            category: 'Double',
            description: '',
            nightlyPrice: '',
            capacity: 2,
            floor: 1,
            amenities: 'High-Speed Wi-Fi, Smart TV, Rain Shower',
            imageUrl: '',
            status: 'available',
          }
    );
    setModalOpen(true);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadApi.uploadImage(file, 'grand-horizon/rooms');
      setForm((prev) => ({ ...prev, imageUrl: res.url }));
      toast.success('Room image uploaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        roomNumber: form.roomNumber,
        title: form.title,
        category: form.category,
        description: form.description,
        nightlyPrice: Number(form.nightlyPrice),
        capacity: Number(form.capacity),
        floor: Number(form.floor),
        amenities: form.amenities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        images: form.imageUrl ? [form.imageUrl] : [],
        status: form.status,
      };
      if (editingRoom) {
        await roomsApi.update(editingRoom._id, payload);
        toast.success('Room updated');
      } else {
        await roomsApi.create(payload);
        toast.success('Room created');
      }
      setModalOpen(false);
      loadRooms();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await roomsApi.remove(id);
      toast.success('Room deleted');
      loadRooms();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleQuickStatusChange = async (room, nextStatus) => {
    if (nextStatus === room.status) return;
    try {
      await roomsApi.update(room._id, { status: nextStatus });
      const label =
        ROOM_STATUS_OPTIONS.find((opt) => opt.value === nextStatus)?.label || nextStatus;
      toast.success(`Room ${room.roomNumber} status updated to ${label}`);
      loadRooms();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">Room Inventory ({rooms.length})</h2>
        <button type="button" onClick={() => openModal()} className="btn-primary py-2 text-xs">
          <Plus className="h-4 w-4" /> Add Room
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rooms.map((r) => (
          <div key={r._id} className="card-surface overflow-hidden">
            <img
              src={r.images?.[0] || 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=700&q=80'}
              alt={r.title}
              className="h-40 w-full object-cover"
            />
            <div className="p-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-navy">
                  Room {r.roomNumber} • {r.category}
                </span>
                <StatusBadge status={r.status} />
              </div>
              <h3 className="mt-1 font-serif text-lg font-bold text-navy">{r.title}</h3>
              <p className="mt-1 text-sm font-semibold text-gold-dark">
                {formatCurrency(r.nightlyPrice)} / night • Cap: {r.capacity}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <select
                  value={r.status}
                  onChange={(e) => handleQuickStatusChange(r, e.target.value)}
                  className="input-field py-1.5 text-xs"
                  aria-label={`Change status for room ${r.roomNumber}`}
                >
                  {ROOM_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => openModal(r)}
                    className="btn-outline py-1 px-2.5 text-xs"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Edit
                  </button>
                  {user?.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => handleDelete(r._id)}
                      className="btn-outline py-1 px-2.5 text-xs border-rose-200 text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Room Number (e.g. 501)"
              value={form.roomNumber}
              onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
              className="input-field"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              {['Single', 'Double', 'Deluxe', 'Family'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            placeholder="Suite Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="input-field"
          />
          <textarea
            rows={2}
            required
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-field"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="number"
              required
              min="1"
              placeholder="Nightly Price"
              value={form.nightlyPrice}
              onChange={(e) => setForm({ ...form, nightlyPrice: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              required
              min="1"
              max="10"
              placeholder="Capacity"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              className="input-field"
            />
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="input-field"
            >
              {ROOM_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            placeholder="Amenities (comma-separated)"
            value={form.amenities}
            onChange={(e) => setForm({ ...form, amenities: e.target.value })}
            className="input-field"
          />
          <div className="space-y-2">
            <input
              type="text"
              placeholder="Unique Image URL"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className="input-field"
            />
            <p className="text-[11px] text-navy/55">
              Each room and menu item must use a unique photo.
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-gold-dark hover:underline">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Uploading...' : 'Or upload room image'}
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
          <button type="submit" className="btn-primary w-full py-2.5">
            {editingRoom ? 'Save Room' : 'Create Room'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
