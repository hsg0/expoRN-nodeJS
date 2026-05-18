// config/mongoDB.js

import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI in .env");
  process.exit(1);
}

export const connectToMongoDB = async () => {
  try {
    console.log("Connecting to MongoDB cluster...");

    await mongoose.connect(MONGODB_URI);

    console.log("Connected to MongoDB cluster");

    return mongoose.connection;
  } catch (error) {
    console.error("Error connecting to MongoDB:", error.message);
    process.exit(1);
  }
};

export const disconnectFromMongoDB = async () => {
  try {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  } catch (error) {
    console.error("Error disconnecting from MongoDB:", error.message);
    process.exit(1);
  }
};