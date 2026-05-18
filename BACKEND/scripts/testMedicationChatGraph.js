import { connectToMongoDB, disconnectFromMongoDB } from "../config/mongoDB.js";
import { medicationChatGraph } from "../graphs/medicationChatGraph.js";

const main = async () => {
  try {
    console.log("Testing medication chat LangGraph...");

    await connectToMongoDB();

    const result = await medicationChatGraph.invoke({
      conversationId: "graph-test-1",
      userMessage: "blood pressure medication",
      recentMessages: [],
    });

    console.log("Graph result:");
    console.dir(result, {
      depth: null,
      colors: true,
    });
  } catch (error) {
    console.error("Medication chat graph test failed:", error);
  } finally {
    await disconnectFromMongoDB();
  }
};

main();
