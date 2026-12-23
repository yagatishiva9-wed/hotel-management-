import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cartApi } from '../services/api';
import { useAuth } from './AuthContext';
import { useLocationPricing } from './LocationContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { getAdjustedPrice } = useLocationPricing();
  const [cart, setCart] = useState({ items: [] });
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({ items: [] });
      return;
    }
    setLoading(true);
    try {
      const data = await cartApi.get();
      setCart(data || { items: [] });
    } catch {
      setCart({ items: [] });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addItem = async (foodItemId, quantity = 1, notes = '') => {
    const data = await cartApi.addItem({ foodItemId, quantity, notes });
    setCart(data);
    return data;
  };

  const updateItem = async (foodItemId, payload) => {
    const data = await cartApi.updateItem(foodItemId, payload);
    setCart(data);
    return data;
  };

  const removeItem = async (foodItemId) => {
    const data = await cartApi.removeItem(foodItemId);
    setCart(data);
    return data;
  };

  const clearCart = async () => {
    const data = await cartApi.clear();
    setCart(data);
    return data;
  };

  const itemCount = useMemo(
    () => (cart?.items || []).reduce((sum, i) => sum + (i.quantity || 0), 0),
    [cart]
  );

  const subtotal = useMemo(
    () =>
      (cart?.items || []).reduce(
        (sum, i) => sum + getAdjustedPrice(i.foodItem?.price || 0) * (i.quantity || 0),
        0
      ),
    [cart, getAdjustedPrice]
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        itemCount,
        subtotal,
        fetchCart,
        addItem,
        updateItem,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
