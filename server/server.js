import mongoose from 'mongoose';
import config from './config.js';
import app from './app.js';
import Course from './models/Course.js';
import Task from './models/Task.js';

async function start() {
  try {
    await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 5000 });
    // Make sure the unique index on Course.code exists before serving requests.
    await Promise.all([Course.init(), Task.init()]);
  } catch (err) {
    // Exit non-zero: Compose (restart: unless-stopped) tries again until MongoDB is ready.
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  }

  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(`API listening on 0.0.0.0:${config.port} (${config.nodeEnv})`);
  });

  const shutdown = () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start();
