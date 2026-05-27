const mongoose = require('mongoose');

const { config } = require('../config/env');

let connectionPromise;

const connectDB = async () => {
  if (!config.mongoUri || config.mongoUri.includes('<db_password>')) {
    console.warn('MONGO_URI is not configured with a real password; MongoDB connection skipped');
    return null;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(config.mongoUri, {
      serverApi: {
        version: mongoose.mongo.ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
      },
      serverSelectionTimeoutMS: config.mongoServerSelectionTimeoutMs,
    });
  }

  await connectionPromise;
  console.log('MongoDB connected');
  return mongoose.connection;
};

const getDBStatus = () => ({
  state: mongoose.connection.readyState,
  name: mongoose.connection.name || null,
  host: mongoose.connection.host || null,
});

module.exports = { connectDB, getDBStatus };
