const dns = require('dns');
const mongoose = require('mongoose');
const env = require('./env');

let supportsTransactions = false;

const ensureSrvDnsServers = (uri) => {
  if (!uri || !uri.startsWith('mongodb+srv://')) return;
  const servers = dns.getServers();
  const onlyLoopback = servers.length > 0 && servers.every((s) => s === '127.0.0.1' || s === '::1');
  if (onlyLoopback) {
    dns.setServers(['1.1.1.1', '8.8.8.8']);
  }
};

const connectDB = async (uri = env.mongoUri) => {
  ensureSrvDnsServers(uri);
  const conn = await mongoose.connect(uri);
  try {
    const admin = conn.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    supportsTransactions = false;
  }
  return conn;
};

const canUseTransactions = () => supportsTransactions;

module.exports = { connectDB, canUseTransactions };
