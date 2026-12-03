const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const seedDatabase = require('./utils/seed');

const startServer = async () => {
  try {
    await connectDB();
    await seedDatabase();
    app.listen(env.port, () => {
      console.log(`TeamHub server running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();
