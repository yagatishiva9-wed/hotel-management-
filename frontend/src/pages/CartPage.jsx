import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CreditCard, MapPin, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useLocationPricing } from '../context/LocationContext';
import { groupLocationsByRegion } from '../utils/locations';
import { useToast } from '../context/ToastContext';
import { bookingsApi, ordersApi, paymentsApi, tablesApi } from '../services/api';
import { formatCurrency, splitGst } from '../utils/formatters';
import { RazorpayModal } from '../components/RazorpayModal';

export const CartPage = () => {
  const { cart, subtotal, updateItem, removeItem, clearCart, fetchCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const { locations, locationCode, selectedLocation, setLocationCode, taxRate, getAdjustedPrice } =
    useLocationPricing();
  const toast = useToast();
  const navigate = useNavigate();

  const [orderType, setOrderType] = useState('dine_in');
  const [tables, setTables] = useState([]);
  const [checkedInBookings, setCheckedInBookings] = useState([]);
  const [tableId, setTableId] = useState('');
  const [roomBookingId, setRoomBookingId] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [placing, setPlacing] = useState(false);

  const [paymentSession, setPaymentSession] = useState(null);
  const [payModalOpen, setPayModalOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    const loadRefs = async () => {
      try {
        const [tbls, myBks] = await Promise.all([tablesApi.getAll(), bookingsApi.getMy()]);
        setTables(tbls);
        const active = myBks.filter((b) => b.status === 'Checked-in');
        setCheckedInBookings(active);
        if (active[0]) setRoomBookingId(active[0]._id);
      } catch {
        // ignore
      }
    };
    loadRefs();
  }, [isAuthenticated]);

  const items = cart?.items || [];
  const taxEstimate = (subtotal * taxRate) / 100;

  const handlePlaceOrder = async (payNow) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (orderType === 'room_service' && !roomBookingId) {
      toast.error('You need an active Checked-in room stay for room service delivery.');
      return;
    }
    setPlacing(true);
    try {
      const order = await ordersApi.create({
        fromCart: true,
        orderType,
        location: locationCode,
        tableId: orderType === 'dine_in' && tableId ? tableId : undefined,
        roomBookingId: orderType === 'room_service' ? roomBookingId : undefined,
        couponCode,
        specialInstructions,
      });
      await fetchCart();
      toast.success(`Order ${order.orderNumber} placed!`);

      if (payNow) {
        const session = await paymentsApi.create({
          referenceType: 'restaurant_order',
          referenceId: order._id,
        });
        setPaymentSession(session);
        setPayModalOpen(true);
      } else {
        navigate('/my-orders');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPlacing(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-navy/30" />
        <h1 className="mt-4 font-serif text-3xl font-bold text-navy">Sign In to View Your Cart</h1>
        <p className="mt-2 text-sm text-navy/60">
          Your dining cart is saved securely to your guest account.
        </p>
        <Link to="/login" className="btn-primary mt-6">
          Sign In
        </Link>
      </div>
    );
  }

  if (user?.role === 'admin') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-navy/30" />
        <h1 className="mt-4 font-serif text-3xl font-bold text-navy">Admin View Only</h1>
        <p className="mt-2 text-sm text-navy/60">
          Admin accounts cannot add dishes to cart or place restaurant orders.
        </p>
        <Link to="/admin" className="btn-primary mt-6">
          Back to Admin Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-navy sm:text-3xl">Dining Cart & Checkout</h1>
          <p className="mt-1 text-sm text-navy/60">Review your selections and choose service mode.</p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="card-surface mt-6 p-8 text-center sm:mt-8 sm:p-12">
          <ShoppingBag className="mx-auto h-12 w-12 text-navy/30" />
          <h2 className="mt-4 font-serif text-2xl font-bold text-navy">Your cart is empty</h2>
          <p className="mt-1 text-sm text-navy/60">
            Explore our artisanal mains, starters, and signature beverages.
          </p>
          <Link to="/menu" className="btn-gold mt-6">
            Browse Menu
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-3">
          {/* Items */}
          <div className="space-y-3.5 sm:space-y-4 lg:col-span-2">
            {items.map((item) => {
              const food = item.foodItem;
              return (
                <div
                  key={food._id}
                  className="card-surface flex flex-col gap-3.5 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4"
                >
                  <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                    <img
                      src={food.image || '/images/food-placeholder.svg'}
                      alt={food.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/images/food-placeholder.svg';
                      }}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover sm:h-20 sm:w-20"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate font-serif text-base font-bold text-navy sm:text-lg">{food.name}</h3>
                      <p className="text-sm font-semibold text-gold-dark">
                        {formatCurrency(getAdjustedPrice(food.price))}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-navy/10 pt-3 sm:justify-end sm:gap-4 sm:border-0 sm:pt-0">
                    <div className="flex items-center rounded-lg border border-navy/15 bg-cream">
                      <button
                        type="button"
                        onClick={() => updateItem(food._id, { quantity: item.quantity - 1 })}
                        className="flex h-9 w-9 items-center justify-center text-navy hover:bg-sand"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateItem(food._id, { quantity: item.quantity + 1 })}
                        className="flex h-9 w-9 items-center justify-center text-navy hover:bg-sand"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-right font-bold text-navy sm:w-24">
                        {formatCurrency(getAdjustedPrice(food.price) * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(food._id)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-navy/45 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Checkout Box */}
          <div className="card-surface h-fit space-y-4 p-4 sm:p-6">
            <h2 className="font-serif text-xl font-bold text-navy">Order Summary</h2>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Location ({selectedLocation.priceNote})
              </label>
              <div className="relative mt-1">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-gold-dark" />
                <select
                  value={locationCode}
                  onChange={(e) => setLocationCode(e.target.value)}
                  className="input-field pl-9"
                >
                  {groupLocationsByRegion(locations).map((group) => (
                    <optgroup key={group.region} label={group.region}>
                      {group.items.map((loc) => (
                        <option key={loc.code} value={loc.code}>
                          {loc.name} — {loc.priceNote}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Service Mode
              </label>
              <select
                value={orderType}
                onChange={(e) => setOrderType(e.target.value)}
                className="input-field mt-1"
              >
                <option value="dine_in">Dine-In</option>
                <option value="takeaway">Takeaway</option>
                <option value="room_service">Deliver to My Room (In-House)</option>
              </select>
            </div>

            {orderType === 'dine_in' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                  Table (Optional)
                </label>
                <select
                  value={tableId}
                  onChange={(e) => setTableId(e.target.value)}
                  className="input-field mt-1"
                >
                  <option value="">Any / Walk-in Table</option>
                  {tables.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.tableNumber} ({t.location} • {t.capacity} seats)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {orderType === 'room_service' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                  Checked-in Stay
                </label>
                {checkedInBookings.length === 0 ? (
                  <p className="mt-1 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">
                    No active Checked-in room booking found. Switch to Dine-In or Takeaway.
                  </p>
                ) : (
                  <select
                    value={roomBookingId}
                    onChange={(e) => setRoomBookingId(e.target.value)}
                    className="input-field mt-1"
                  >
                    {checkedInBookings.map((b) => (
                      <option key={b._id} value={b._id}>
                        Room {b.room?.roomNumber} ({b.bookingNumber})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Coupon Code (WELCOME10 / FEAST15)
              </label>
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Optional coupon"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-navy/60">
                Kitchen Instructions
              </label>
              <textarea
                rows={2}
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Allergies, spice preference..."
                className="input-field mt-1"
              />
            </div>

            <div className="space-y-2 border-t border-navy/10 pt-4 text-sm">
              <div className="flex justify-between text-navy/75">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {(() => {
                const gst = splitGst(taxRate, taxEstimate);
                return (
                  <>
                    <div className="flex justify-between text-navy/75">
                      <span>Estimated CGST ({gst.cgstRate}%)</span>
                      <span>{formatCurrency(gst.cgstAmount)}</span>
                    </div>
                    <div className="flex justify-between text-navy/75">
                      <span>Estimated SGST ({gst.sgstRate}%)</span>
                      <span>{formatCurrency(gst.sgstAmount)}</span>
                    </div>
                    <div className="flex justify-between font-medium text-navy/85">
                      <span>Total GST ({gst.taxRate}%)</span>
                      <span>{formatCurrency(gst.taxAmount)}</span>
                    </div>
                  </>
                );
              })()}
              <div className="flex justify-between border-t border-navy/10 pt-2 text-base font-bold text-navy">
                <span>Estimated Total</span>
                <span>{formatCurrency(subtotal + taxEstimate)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={placing}
              onClick={() => handlePlaceOrder(true)}
              className="btn-primary w-full py-3 justify-center"
            >
              <CreditCard className="h-4 w-4 text-gold" />
              {placing ? 'Placing Order...' : 'Place Order & Pay Now'}
            </button>
            <button
              type="button"
              disabled={placing}
              onClick={() => handlePlaceOrder(false)}
              className="btn-outline w-full py-2.5 justify-center"
            >
              {orderType === 'room_service'
                ? 'Charge to Room Bill'
                : 'Place Order (Pay Later)'}
            </button>
          </div>
        </div>
      )}

      <RazorpayModal
        isOpen={payModalOpen}
        onClose={() => {
          setPayModalOpen(false);
          navigate('/my-orders');
        }}
        paymentSession={paymentSession}
        description="Grand Horizon Restaurant Order"
        onPaymentSuccess={() => navigate('/my-orders')}
      />
    </div>
  );
};
