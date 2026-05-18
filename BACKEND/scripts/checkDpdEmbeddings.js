import mongoose from "mongoose";
import { connectToMongoDB, disconnectFromMongoDB } from "../config/mongoDB.js";

const main = async () => {
  try {
    console.log("Checking DPD product embeddings...");

    await connectToMongoDB();

    const rxAiDb = mongoose.connection.useDb("rx_ai");
    const productCollection = rxAiDb.db.collection("dpd_products");

    const totalProducts = await productCollection.countDocuments();

    const withEmbeddings = await productCollection.countDocuments({
      embedding: { $exists: true, $not: { $size: 0 } },
    });

    const missingEmbeddings = await productCollection.countDocuments({
      $or: [{ embedding: { $exists: false } }, { embedding: { $size: 0 } }],
    });

    const sampleEmbedded = await productCollection.findOne({
      embedding: { $exists: true, $not: { $size: 0 } },
    });

    console.log("Total products:", totalProducts);
    console.log("Products with embeddings:", withEmbeddings);
    console.log("Products missing embeddings:", missingEmbeddings);

    if (sampleEmbedded) {
      console.log("Sample product:", sampleEmbedded.brandName);
      console.log("Embedding model:", sampleEmbedded.embeddingModel);
      console.log("Embedding dimensions:", sampleEmbedded.embedding.length);
    }
  } catch (error) {
    console.error("Embedding check failed:", error);
  } finally {
    await disconnectFromMongoDB();
  }
};

main();