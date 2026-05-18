import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { JsonOutputParser } from "@langchain/core/output_parsers";
import dotenv from "dotenv";

dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY in .env");
  process.exit(1);
}

const model = new ChatOpenAI({
  apiKey: OPENAI_API_KEY,
  model: "gpt-4.1-mini",
  temperature: 0,
});

const allowedIntents = [
  "new_search",
  "filter_non_prescription",
  "compare_products",
  "show_strengths",
  "select_product",
  "unknown",
];

export const classifyMedicationIntent = async ({
  userMessage,
  hasPreviousResults = false,
}) => {
  try {
    console.log("classifyMedicationIntent called");
    console.log("userMessage:", userMessage);
    console.log("hasPreviousResults:", hasPreviousResults);

    const prompt = ChatPromptTemplate.fromMessages([
      [
        "system",
        `
You are an intent classifier for a medication discovery demo app.

Classify the user's message into exactly one intent.

Allowed intents:
- new_search: user wants to search for medication products or asks about a medication/category
- filter_non_prescription: user wants OTC / non-prescription / no-prescription options
- compare_products: user wants to compare previous results
- show_strengths: user asks what strengths, product strengths, forms, or listed doses are available
- select_product: user wants to add/select a numbered previous product
- unknown: unclear message

Important:
- This app does not prescribe, diagnose, recommend personal dosage, or fulfill medication orders.
- "dose", "dosage", or "how much should I take" should usually become show_strengths if previous results exist, because we can show database product strengths only.
- If user says "add", "put", "cart", "select", "choose" with first/second/third/1/2/3, classify as select_product.
- If user asks for "difference", "compare", "which is different", classify as compare_products.
- If user asks "OTC", "over the counter", "without prescription", "non prescription", classify as filter_non_prescription.
- If user asks for a medication name like Tylenol, Visine, metformin, amlodipine, or a category like allergy medicine, classify as new_search.

Return ONLY valid JSON.
        `.trim(),
      ],
      [
        "human",
        `
User message: {userMessage}
Has previous medication results: {hasPreviousResults}

Return JSON in this exact shape:
{
  "intent": "new_search",
  "reason": "brief reason",
  "confidence": 0.0
}
        `.trim(),
      ],
    ]);

    const chain = prompt.pipe(model).pipe(new JsonOutputParser());

    const result = await chain.invoke({
      userMessage,
      hasPreviousResults,
    });

    console.log("Intent classifier raw result:", result);

    const intent = allowedIntents.includes(result.intent)
      ? result.intent
      : "unknown";

    return {
      intent,
      reason: result.reason || "",
      confidence: Number(result.confidence || 0),
    };
  } catch (error) {
    console.error("classifyMedicationIntent failed:", error.message);

    return {
      intent: "new_search",
      reason: "Fallback to new_search after classifier error",
      confidence: 0,
    };
  }
};
