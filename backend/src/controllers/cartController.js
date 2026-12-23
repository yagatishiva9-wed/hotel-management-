const { Cart, FoodItem } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');

const getPopulatedCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate(
    'items.foodItem',
    'name price image isAvailable isVegetarian category'
  );
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  } else {
    // Filter out any deleted food items cleanly
    const validItems = cart.items.filter((i) => i.foodItem !== null);
    if (validItems.length !== cart.items.length) {
      cart.items = validItems;
      await cart.save();
    }
  }
  return cart;
};

const getCart = async (req, res, next) => {
  try {
    const cart = await getPopulatedCart(req.user._id);
    return sendSuccess(res, cart, 'Cart retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const addCartItem = async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return next(new AppError('Admin accounts cannot add dishes to cart.', 403));
    }
    const { foodItemId, quantity = 1, notes = '' } = req.body;
    const food = await FoodItem.findById(foodItemId);
    if (!food) {
      return next(new AppError('Food item not found.', 404));
    }
    if (!food.isAvailable) {
      return next(new AppError(`${food.name} is currently unavailable.`, 400));
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({
        user: req.user._id,
        items: [{ foodItem: foodItemId, quantity: Number(quantity), notes }],
      });
    } else {
      const idx = cart.items.findIndex((i) => String(i.foodItem) === String(foodItemId));
      if (idx > -1) {
        cart.items[idx].quantity = Math.min(50, cart.items[idx].quantity + Number(quantity));
        if (notes) cart.items[idx].notes = notes;
      } else {
        cart.items.push({ foodItem: foodItemId, quantity: Number(quantity), notes });
      }
      await cart.save();
    }

    const populated = await getPopulatedCart(req.user._id);
    return sendSuccess(res, populated, 'Item added to cart');
  } catch (err) {
    next(err);
  }
};

const updateCartItem = async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return next(new AppError('Admin accounts cannot modify a dining cart.', 403));
    }
    const { quantity, notes } = req.body;
    const { foodItemId } = req.params;

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return next(new AppError('Cart not found.', 404));
    }

    const idx = cart.items.findIndex((i) => String(i.foodItem) === String(foodItemId));
    if (idx === -1) {
      return next(new AppError('Item not found in cart.', 404));
    }

    if (quantity !== undefined && Number(quantity) <= 0) {
      cart.items.splice(idx, 1);
    } else {
      if (quantity !== undefined) cart.items[idx].quantity = Math.min(50, Number(quantity));
      if (notes !== undefined) cart.items[idx].notes = notes;
    }

    await cart.save();
    const populated = await getPopulatedCart(req.user._id);
    return sendSuccess(res, populated, 'Cart updated');
  } catch (err) {
    next(err);
  }
};

const removeCartItem = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = cart.items.filter(
        (i) => String(i.foodItem) !== String(req.params.foodItemId)
      );
      await cart.save();
    }
    const populated = await getPopulatedCart(req.user._id);
    return sendSuccess(res, populated, 'Item removed from cart');
  } catch (err) {
    next(err);
  }
};

const clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } }, { upsert: true });
    const populated = await getPopulatedCart(req.user._id);
    return sendSuccess(res, populated, 'Cart cleared');
  } catch (err) {
    next(err);
  }
};

module.exports = { getCart, addCartItem, updateCartItem, removeCartItem, clearCart };
