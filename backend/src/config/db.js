const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

const registerCleanup = () => {
  const stopMemoryServer = async () => {
    if (memoryServer) {
      try {
        await mongoose.disconnect();
        await memoryServer.stop();
        memoryServer = null;
      } catch {
        // ignore cleanup errors on shutdown
      }
    }
  };

  process.once('SIGINT', async () => {
    await stopMemoryServer();
    process.exit(0);
  });

  process.once('SIGTERM', async () => {
    await stopMemoryServer();
    process.exit(0);
  });

  process.once('SIGUSR2', async () => {
    await stopMemoryServer();
    process.kill(process.pid, 'SIGUSR2');
  });
};

const connectDB = async (uri = env.mongodbUri) => {
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    return conn;
  } catch (err) {
    if (env.nodeEnv === 'production') {
      throw err;
    }

    // Fallback to embedded mongodb-memory-server in development if local mongod isn't running
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const dbPath = path.resolve(__dirname, '../../.mongodb-data');
      fs.mkdirSync(dbPath, { recursive: true });

      try {
        memoryServer = await MongoMemoryServer.create({
          instance: {
            dbPath,
            storageEngine: 'wiredTiger',
          },
        });
      } catch {
        // If persistent dbPath lock is still held during quick restart, use ephemeral instance
        memoryServer = await MongoMemoryServer.create();
      }

      registerCleanup();
      const memUri = memoryServer.getUri();
      console.warn(
        `[TeamHub] Could not reach MongoDB at ${uri}. Started embedded MongoDB.`
      );
      return await mongoose.connect(memUri);
    } catch (fallbackErr) {
      console.error('MongoDB connection failed and embedded fallback could not start:', fallbackErr);
      throw err;
    }
  }
};

module.exports = connectDB;
