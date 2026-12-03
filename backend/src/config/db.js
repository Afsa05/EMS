const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async (uri = env.mongodbUri) => {
  const conn = await mongoose.connect(uri);
  return conn;
};

module.exports = connectDB;
