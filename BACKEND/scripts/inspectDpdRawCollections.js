import mongoose from "mongoose";
import { connectToMongoDB, disconnectFromMongoDB } from "../config/mongoDB.js";

const collectionsToInspect = [
  "dpd_drug",
  "dpd_ingred",
  "dpd_comp",
  "dpd_form",
  "dpd_route",
  "dpd_schedule",
  "dpd_status",
  "dpd_ther",
  "dpd_package",
  "dpd_pharm",
  "dpd_biosimilar",
  "dpd_vet",
];

const inspectCollection = async (rxAiDb, collectionName) => {
  console.log("==================================================");
  console.log(`Inspecting collection: ${collectionName}`);

  const collection = rxAiDb.db.collection(collectionName);

  const count = await collection.countDocuments();
  console.log("Total documents:", count);

  const sampleDocs = await collection.find({}).limit(3).toArray();

  console.dir(sampleDocs, {
    depth: null,
    colors: true,
  });
};

const main = async () => {
  try {
    console.log("Starting raw DPD inspection...");

    await connectToMongoDB();

    const rxAiDb = mongoose.connection.useDb("rx_ai");

    console.log("Using database:", rxAiDb.name);

    for (const collectionName of collectionsToInspect) {
      await inspectCollection(rxAiDb, collectionName);
    }

    console.log("Raw DPD inspection complete.");
  } catch (error) {
    console.error("Inspection failed:", error);
  } finally {
    await disconnectFromMongoDB();
  }
};

main();