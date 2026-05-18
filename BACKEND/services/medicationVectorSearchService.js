import mongoose from "mongoose";
import { openai, EMBEDDING_MODEL } from "../config/openAI.js";

export const createMedicationQueryEmbedding = async (query) => {
  console.log("createMedicationQueryEmbedding called");
  console.log("Query:", query);

  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: query,
  });

  console.log("Medication query embedding created");
  console.log("Embedding dimensions:", response.data[0].embedding.length);

  return response.data[0].embedding;
};

export const searchMedicationsByVector = async ({
  query,
  limit = 5,
  numCandidates = 150,
}) => {
  console.log("searchMedicationsByVector called");
  console.log("Query:", query);
  console.log("Limit:", limit);

  const safeLimit = Math.min(Number(limit) || 5, 25);

  const rxAiDb = mongoose.connection.useDb("rx_ai");
  const productCollection = rxAiDb.db.collection("dpd_products");

  const queryEmbedding = await createMedicationQueryEmbedding(query);

  const results = await productCollection
    .aggregate([
      {
        $vectorSearch: {
          index: "vector_index",
          path: "embedding",
          queryVector: queryEmbedding,
          numCandidates,
          limit: safeLimit,
        },
      },
      {
        $project: {
          _id: 0,
          drugCode: 1,
          din: 1,
          brandName: 1,
          descriptor: 1,
          activeIngredients: 1,
          ingredientDetails: 1,
          companyName: 1,
          dosageForms: 1,
          routes: 1,
          schedules: 1,
          status: 1,
          therapeuticClasses: 1,
          atcCodes: 1,
          searchableText: 1,
          score: {
            $meta: "vectorSearchScore",
          },
        },
      },
    ])
    .toArray();

  console.log("Vector medication results found:", results.length);

  return results;
};
