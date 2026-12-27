const { getOrCreateSettings } = require('./sequences');
const { AppError } = require('./apiResponse');

const roundCurrency = (amount) => Math.round((Number(amount) + Number.EPSILON) * 100) / 100;

const calculatePricing = async ({ subtotal, couponCode = '', manualDiscount = 0 }) => {
  const settings = await getOrCreateSettings();
  const cleanSubtotal = roundCurrency(subtotal);
  let discountAmount = roundCurrency(manualDiscount || 0);
  let appliedCoupon = '';

  if (couponCode && couponCode.trim()) {
    const normalized = couponCode.trim().toUpperCase();
    const coupon = settings.coupons.find((c) => c.code === normalized && c.isActive);
    if (!coupon) {
      throw new AppError(`Invalid or inactive coupon code: ${normalized}`, 400);
    }
    if (cleanSubtotal < coupon.minOrderAmount) {
      throw new AppError(
        `Coupon ${normalized} requires a minimum amount of ₹${coupon.minOrderAmount}`,
        400
      );
    }
    if (coupon.discountType === 'percentage') {
      discountAmount = (cleanSubtotal * coupon.discountValue) / 100;
      if (coupon.maxDiscountAmount > 0) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
      }
    } else {
      discountAmount = coupon.discountValue;
    }
    discountAmount = roundCurrency(Math.min(discountAmount, cleanSubtotal));
    appliedCoupon = normalized;
  } else {
    discountAmount = roundCurrency(Math.min(discountAmount, cleanSubtotal));
  }

  const taxableAmount = roundCurrency(Math.max(0, cleanSubtotal - discountAmount));
  const taxRate = settings.taxRate;
  const cgstRate = roundCurrency(taxRate / 2);
  const sgstRate = roundCurrency(taxRate - cgstRate);
  const taxAmount = roundCurrency((taxableAmount * taxRate) / 100);
  const cgstAmount = roundCurrency((taxableAmount * cgstRate) / 100);
  const sgstAmount = roundCurrency(taxAmount - cgstAmount);
  const totalAmount = roundCurrency(taxableAmount + taxAmount);

  return {
    subtotal: cleanSubtotal,
    discountAmount,
    couponCode: appliedCoupon,
    taxRate,
    cgstRate,
    sgstRate,
    taxAmount,
    cgstAmount,
    sgstAmount,
    totalAmount,
  };
};

module.exports = { roundCurrency, calculatePricing };
