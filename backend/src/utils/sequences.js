const { Setting } = require('../models');
const env = require('../config/env');

const DEFAULT_COUPONS = [
  {
    code: 'WELCOME10',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 500,
    maxDiscountAmount: 1500,
    isActive: true,
  },
  {
    code: 'STAY500',
    discountType: 'fixed',
    discountValue: 500,
    minOrderAmount: 3000,
    maxDiscountAmount: 500,
    isActive: true,
  },
];

const getOrCreateSettings = async () => {
  let settings = await Setting.findOne({ key: 'global' });
  if (!settings) {
    try {
      settings = await Setting.create({
        key: 'global',
        taxRate: env.defaultTaxRate,
        cancellationCutoffHours: env.cancellationCutoffHours,
        coupons: DEFAULT_COUPONS,
      });
    } catch (err) {
      if (err.code === 11000) {
        settings = await Setting.findOne({ key: 'global' });
      } else {
        throw err;
      }
    }
  }
  return settings;
};

const nextSequenceNumber = async (sequenceField, prefix, session = null) => {
  await getOrCreateSettings();
  const options = { new: true };
  if (session) options.session = session;

  const updated = await Setting.findOneAndUpdate(
    { key: 'global' },
    { $inc: { [sequenceField]: 1 } },
    options
  );
  const seq = updated[sequenceField];
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
};

module.exports = { getOrCreateSettings, nextSequenceNumber };
