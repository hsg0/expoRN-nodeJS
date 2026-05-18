import mongoose from "mongoose";
import { connectToMongoDB, disconnectFromMongoDB } from "../config/mongoDB.js";
import { openai, EMBEDDING_MODEL } from "../config/openAI.js";

const BATCH_SIZE = 50;

const createEmbedding = async (text) => {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  });

  return response.data[0].embedding;
};

const main = async () => {
  try {
    console.log("Starting DPD product embedding job...");

    await connectToMongoDB();

    const rxAiDb = mongoose.connection.useDb("rx_ai");
    const productCollection = rxAiDb.db.collection("dpd_products");

    console.log("Using database:", rxAiDb.name);

    const totalMissingEmbeddings = await productCollection.countDocuments({
      $or: [{ embedding: { $exists: false } }, { embedding: { $size: 0 } }],
    });

    console.log("Products missing embeddings:", totalMissingEmbeddings);

    let processed = 0;

    while (true) {
      const products = await productCollection
        .find({
          $or: [{ embedding: { $exists: false } }, { embedding: { $size: 0 } }],
        })
        .limit(BATCH_SIZE)
        .toArray();

      if (products.length === 0) {
        console.log("No more products missing embeddings.");
        break;
      }

      console.log(`Processing batch of ${products.length} products...`);

      for (const product of products) {
        try {
          const text = product.searchableText;

          if (!text) {
            console.log("Skipping product with no searchableText:", product._id);
            continue;
          }

          console.log(
            `Embedding ${product.brandName} | DIN: ${product.din} | drugCode: ${product.drugCode}`
          );

          const embedding = await createEmbedding(text);

          await productCollection.updateOne(
            { _id: product._id },
            {
              $set: {
                embedding,
                embeddingModel: EMBEDDING_MODEL,
                embeddedAt: new Date(),
              },
            }
          );

          processed += 1;

          console.log(
            `Embedded ${processed} / ${totalMissingEmbeddings}: ${product.brandName}`
          );
        } catch (error) {
          console.error(
            `Failed embedding product ${product.brandName}:`,
            error.message
          );
        }
      }
    }

    console.log("DPD product embedding job complete.");
  } catch (error) {
    console.error("Embedding job failed:", error);
  } finally {
    await disconnectFromMongoDB();
  }
};

main();