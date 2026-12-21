const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { getOrCreateSettings } = require('./utils/sequences');

const startServer = async () => {
  try {
    await connectDB();
    await getOrCreateSettings();
    app.listen(env.port, () => {
      console.log(`Grand Horizon API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();
