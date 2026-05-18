import mongoose from "mongoose";
import { connectToMongoDB, disconnectFromMongoDB } from "../config/mongoDB.js";
import { openai, EMBEDDING_MODEL } from "../config/openAI.js";

const createEmbedding = async (text) => {
  console.log("Creating query embedding...");

  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  });

  console.log("Query embedding created.");
  console.log("Embedding dimensions:", response.data[0].embedding.length);

  return response.data[0].embedding;
};

const semanticSearch = async (query) => {
  console.log("Starting DPD vector search test...");

  await connectToMongoDB();

  const rxAiDb = mongoose.connection.useDb("rx_ai");
  const productCollection = rxAiDb.db.collection("dpd_products");

  console.log("Using database:", rxAiDb.name);
  console.log("Searching query:", query);

  const queryEmbedding = await createEmbedding(query);

  const results = await productCollection
    .aggregate([
      {
        $vectorSearch: {
          index: "vector_index",
          path: "embedding",
          queryVector: queryEmbedding,
          numCandidates: 100,
          limit: 10,
        },
      },
      {
        $project: {
          _id: 0,
          drugCode: 1,
          din: 1,
          brandName: 1,
          activeIngredients: 1,
          ingredientDetails: 1,
          companyName: 1,
          dosageForms: 1,
          routes: 1,
          schedules: 1,
          status: 1,
          therapeuticClasses: 1,
          score: {
            $meta: "vectorSearchScore",
          },
        },
      },
    ])
    .toArray();

  console.log("Results found:", results.length);

  results.forEach((item, index) => {
    console.log("--------------------------------------------------");
    console.log(`#${index + 1}`);
    console.log("Score:", item.score);
    console.log("Brand:", item.brandName);
    console.log("DIN:", item.din);
    console.log("Ingredients:", item.activeIngredients);
    console.log("Strength:", item.ingredientDetails);
    console.log("Company:", item.companyName);
    console.log("Forms:", item.dosageForms);
    console.log("Routes:", item.routes);
    console.log("Schedules:", item.schedules);
    console.log("Status:", item.status);
    console.log("Therapeutic Classes:", item.therapeuticClasses);
  });
};

const main = async () => {
  try {
    const query =
      process.argv.slice(2).join(" ") ||
      "medicine for diabetes and blood sugar control";

    await semanticSearch(query);
  } catch (error) {
    console.error("Vector search test failed:", error.message);
  } finally {
    await disconnectFromMongoDB();
  }
};

main();