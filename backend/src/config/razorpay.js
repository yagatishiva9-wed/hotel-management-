const Razorpay = require('razorpay');
const env = require('./env');

const hasLiveTestKeys = () =>
  Boolean(
    env.razorpayKeyId &&
      env.razorpayKeySecret &&
      !env.razorpayKeyId.includes('demo') &&
      !env.razorpayKeyId.includes('your_key_id')
  );

let razorpayInstance = null;

const getRazorpayClient = () => {
  if (!hasLiveTestKeys()) {
    return null;
  }
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    });
  }
  return razorpayInstance;
};

module.exports = { getRazorpayClient, hasLiveTestKeys };
