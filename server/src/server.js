require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./config/db');
const { createShutdown } = require('./utils/gracefulShutdown');

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await connectDB();
    const server = app.listen(PORT, () =>
      console.log(`JobTrackr API listening on http://localhost:${PORT}`),
    );

    const shutdown = createShutdown({ server, disconnect: () => mongoose.disconnect() });
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
