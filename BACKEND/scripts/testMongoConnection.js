import mongoose from "mongoose";
import { connectToMongoDB, disconnectFromMongoDB } from "../config/mongoDB.js";

const testConnection = async () => {
  try {
    console.log("Starting MongoDB connection test...");

    await connectToMongoDB();

    const rxAiDb = mongoose.connection.useDb("rx_ai");

    console.log("Cluster connected:", mongoose.connection.readyState === 1);
    console.log("Selected database with useDb:", rxAiDb.name);

    const collections = await rxAiDb.db.listCollections().toArray();

    console.log("Collections found:", collections.length);
    console.log(
      "Collection names:",
      collections.map((collection) => collection.name)
    );
  } catch (error) {
    console.error("MongoDB test failed:", error.message);
  } finally {
    await disconnectFromMongoDB();
  }
};

testConnection();