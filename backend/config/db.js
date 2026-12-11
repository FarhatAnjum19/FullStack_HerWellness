
const mongoose = require("mongoose");
require("dotenv").config();

// Connects Mongoose to the MongoDB database configured in backend/.env.
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: process.env.MONGO_DB_NAME || undefined,
    });

    console.log(`MongoDB Connected Successfully: ${mongoose.connection.name}`);
  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
