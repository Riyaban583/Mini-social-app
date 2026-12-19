const mongoose = require('mongoose');

/**
 * Establishes connection to MongoDB (local or Atlas) using MONGODB_URI.
 * Uses strictQuery to ensure cleaner query filtering in Mongoose 8.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Add it to backend/.env (see .env.example).'
    );
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${conn.connection.host} (db: ${conn.connection.name})`);
  return conn;
}

module.exports = connectDB;
