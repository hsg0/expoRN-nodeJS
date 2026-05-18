import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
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
  temperature: 0.2,
});

const formatMedicationResultsForContext = (results = []) => {
  console.log("formatMedicationResultsForContext called");

  if (!results || results.length === 0) {
    return "No medication product results were retrieved.";
  }

  return results
    .slice(0, 8)
    .map((item, index) => {
      const ingredients = (item.activeIngredients || []).join(", ") || "N/A";

      const strengths =
        (item.ingredientDetails || [])
          .map((ingredient) => {
            return `${ingredient.name} ${ingredient.strength} ${ingredient.unit}`;
          })
          .join(", ") || "N/A";

      const routes = (item.routes || []).join(", ") || "N/A";
      const forms = (item.dosageForms || []).join(", ") || "N/A";
      const schedules = (item.schedules || []).join(", ") || "N/A";
      const therapeuticClasses =
        (item.therapeuticClasses || []).join(", ") || "N/A";
      const atcCodes = (item.atcCodes || []).join(", ") || "N/A";

      return `
Result ${index + 1}
Brand name: ${item.brandName || "N/A"}
DIN: ${item.din || "N/A"}
Drug code: ${item.drugCode || "N/A"}
Ingredients: ${ingredients}
Strengths listed in database: ${strengths}
Route: ${routes}
Form: ${forms}
Schedule: ${schedules}
Status: ${item.status || "N/A"}
Company: ${item.companyName || "N/A"}
Therapeutic class: ${therapeuticClasses}
ATC codes: ${atcCodes}
Match score: ${item.score || "N/A"}
`.trim();
    })
    .join("\n\n");
};

export const generateMedicationRagReply = async ({
  userMessage,
  results,
  recentMessages = [],
}) => {
  try {
    console.log("generateMedicationRagReply called");
    console.log("User message:", userMessage);
    console.log("Results count:", results.length);

    const medicationContext = formatMedicationResultsForContext(results);

    const conversationContext = recentMessages
      .slice(-6)
      .map((message) => {
        return `${message.role}: ${message.text || ""}`;
      })
      .join("\n");

    const prompt = ChatPromptTemplate.fromMessages([
      [
        "system",
        `
You are Rx AI, an educational medication discovery assistant for a demo app.

You can:
- Explain medication product options found in the Canadian medication database.
- Summarize ingredients, forms, routes, schedule status, and product strengths listed in the database.
- Help the user compare product information.
- Suggest what the user can review next.

You must not:
- Diagnose the user.
- Prescribe medication.
- Tell the user what medication to take.
- Choose a personal dose.
- Provide personalized dosage instructions based on age, weight, height, sex, ethnicity, or medical history.
- Claim a product is safe or appropriate for the user personally.
- Fulfill or imply real medication orders.

Required wording:
- Say the results are educational database results.
- If prescription products appear, mention clinician/pharmacist review is required.
- If strengths are shown, call them "product strengths listed in the database", not dosage advice.
- Keep the answer concise because it appears in a mobile chat bubble.
        `.trim(),
      ],
      [
        "human",
        `
Recent conversation:
{conversationContext}

User message:
{userMessage}

Retrieved medication product context:
{medicationContext}

Write a helpful, concise educational response based only on the retrieved product context.
        `.trim(),
      ],
    ]);

    const chain = prompt.pipe(model).pipe(new StringOutputParser());

    const reply = await chain.invoke({
      conversationContext: conversationContext || "No previous conversation.",
      userMessage,
      medicationContext,
    });

    console.log("LangChain RAG reply created");

    return reply;
  } catch (error) {
    console.error("generateMedicationRagReply failed:", error.message);

    return "I found medication product results from the database, but I could not generate a detailed explanation right now. You can still review the product cards below.";
  }
};
