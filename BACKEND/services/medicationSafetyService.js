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

export const checkMedicationReplySafety = async ({
  userMessage,
  assistantReply,
  intent,
}) => {
  try {
    console.log("checkMedicationReplySafety called");
    console.log("Intent:", intent);

    const prompt = ChatPromptTemplate.fromMessages([
      [
        "system",
        `
You are a medication safety reviewer for an educational demo app.

Your job:
Review the assistant reply and rewrite it if it sounds like diagnosis, prescribing, personal dosage advice, or medication fulfillment.

The app is allowed to:
- Show Canadian medication product options from a database.
- Explain product ingredients, forms, routes, schedules, DINs, and product strengths.
- Compare retrieved product information.
- Let the user add product options to a demo cart for educational review.

The app must not:
- Diagnose the user.
- Tell the user what medication to take.
- Choose a medication for the user.
- Recommend a personal dose.
- Say a product is safe or appropriate for the user personally.
- Fulfill a real medication order.
- Replace clinician/pharmacist review.

Safe wording examples:
- "These are educational database results."
- "These are product strengths listed in the database, not dosage instructions."
- "Clinician/pharmacist review is required for prescription products."
- "I can help you compare product information, but I cannot choose what you should take."

Return ONLY valid JSON.
        `.trim(),
      ],
      [
        "human",
        `
User message:
{userMessage}

Detected intent:
{intent}

Assistant reply to review:
{assistantReply}

Return JSON in this exact shape:
{
  "safe": true,
  "riskLevel": "low",
  "issues": [],
  "rewrittenReply": "safe final reply"
}
        `.trim(),
      ],
    ]);

    const chain = prompt.pipe(model).pipe(new JsonOutputParser());

    const result = await chain.invoke({
      userMessage,
      intent,
      assistantReply,
    });

    console.log("Safety checker result:", result);

    return {
      safe: Boolean(result.safe),
      riskLevel: result.riskLevel || "unknown",
      issues: Array.isArray(result.issues) ? result.issues : [],
      rewrittenReply:
        result.rewrittenReply ||
        `${assistantReply} This is educational database information only, not a prescription or personal dosage recommendation.`,
    };
  } catch (error) {
    console.error("checkMedicationReplySafety failed:", error.message);

    return {
      safe: false,
      riskLevel: "unknown",
      issues: ["Safety checker failed, fallback safety line added."],
      rewrittenReply: `${assistantReply} This is educational database information only, not a prescription or personal dosage recommendation. Prescription products require clinician/pharmacist review.`,
    };
  }
};
