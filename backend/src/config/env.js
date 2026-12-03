const dotenv = require('dotenv');

dotenv.config();

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/teamhub',
  jwtSecret: process.env.JWT_SECRET || 'teamhub_dev_jwt_secret_key_2026_secure',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientUrl: process.env.CLIENT_URL || 'https://ems-y5mc.onrender.com',
};

module.exports = env;
