import { Annotation, StateGraph, START, END } from "@langchain/langgraph";

import { searchMedicationsByVector } from "../services/medicationVectorSearchService.js";
import { generateMedicationRagReply } from "../services/medicationLangchainRagService.js";
import { classifyMedicationIntent } from "../services/medicationIntentClassifierService.js";
import { checkMedicationReplySafety } from "../services/medicationSafetyService.js";

const MedicationChatState = Annotation.Root({
  conversationId: Annotation({
    value: (x, y) => y ?? x,
    default: () => "demo-conversation",
  }),

  userMessage: Annotation({
    value: (x, y) => y ?? x,
    default: () => "",
  }),

  recentMessages: Annotation({
    value: (x, y) => y ?? x,
    default: () => [],
  }),

  previousResults: Annotation({
    value: (x, y) => y ?? x,
    default: () => [],
  }),

  limit: Annotation({
    value: (x, y) => y ?? x,
    default: () => 5,
  }),

  intent: Annotation({
    value: (x, y) => y ?? x,
    default: () => "new_search",
  }),

  intentReason: Annotation({
    value: (x, y) => y ?? x,
    default: () => "",
  }),

  intentConfidence: Annotation({
    value: (x, y) => y ?? x,
    default: () => 0,
  }),

  results: Annotation({
    value: (x, y) => y ?? x,
    default: () => [],
  }),

  reply: Annotation({
    value: (x, y) => y ?? x,
    default: () => "",
  }),

  nextStep: Annotation({
    value: (x, y) => y ?? x,
    default: () => "new_search",
  }),

  selectedProduct: Annotation({
    value: (x, y) => y ?? x,
    default: () => null,
  }),

  safetyRiskLevel: Annotation({
    value: (x, y) => y ?? x,
    default: () => "low",
  }),

  safetyIssues: Annotation({
    value: (x, y) => y ?? x,
    default: () => [],
  }),

  safetyPassed: Annotation({
    value: (x, y) => y ?? x,
    default: () => true,
  }),

  safetyNotice: Annotation({
    value: (x, y) => y ?? x,
    default: () =>
      "Educational demo only. This app does not diagnose, prescribe, recommend personal dosage, or fulfill medication orders.",
  }),
});

const getPreviousResultsFromMessages = (recentMessages = []) => {
  console.log("getPreviousResultsFromMessages called");

  const lastAssistantMessageWithResults = [...recentMessages]
    .reverse()
    .find(
      (message) =>
        message.role === "assistant" &&
        Array.isArray(message.results) &&
        message.results.length > 0
    );

  const previousResults = lastAssistantMessageWithResults?.results || [];

  console.log("Previous results found:", previousResults.length);

  return previousResults;
};

const getOrdinalIndexFromMessage = (message = "") => {
  console.log("getOrdinalIndexFromMessage called");
  console.log("message:", message);

  const lowerMessage = String(message).toLowerCase().trim();

  const ordinalPatterns = [
    {
      index: 0,
      patterns: [
        /\bfirst\b/,
        /\b1st\b/,
        /\boption\s*1\b/,
        /\bnumber\s*1\b/,
        /\bnumber\s*one\b/,
        /\bproduct\s*1\b/,
        /\bitem\s*1\b/,
        /#\s*1\b/,
      ],
    },
    {
      index: 1,
      patterns: [
        /\bsecond\b/,
        /\b2nd\b/,
        /\boption\s*2\b/,
        /\bnumber\s*2\b/,
        /\bnumber\s*two\b/,
        /\bproduct\s*2\b/,
        /\bitem\s*2\b/,
        /#\s*2\b/,
      ],
    },
    {
      index: 2,
      patterns: [
        /\bthird\b/,
        /\b3rd\b/,
        /\boption\s*3\b/,
        /\bnumber\s*3\b/,
        /\bnumber\s*three\b/,
        /\bproduct\s*3\b/,
        /\bitem\s*3\b/,
        /#\s*3\b/,
      ],
    },
    {
      index: 3,
      patterns: [
        /\bfourth\b/,
        /\b4th\b/,
        /\boption\s*4\b/,
        /\bnumber\s*4\b/,
        /\bnumber\s*four\b/,
        /\bproduct\s*4\b/,
        /\bitem\s*4\b/,
        /#\s*4\b/,
      ],
    },
    {
      index: 4,
      patterns: [
        /\bfifth\b/,
        /\b5th\b/,
        /\boption\s*5\b/,
        /\bnumber\s*5\b/,
        /\bnumber\s*five\b/,
        /\bproduct\s*5\b/,
        /\bitem\s*5\b/,
        /#\s*5\b/,
      ],
    },
  ];

  for (const ordinal of ordinalPatterns) {
    const matched = ordinal.patterns.some((pattern) =>
      pattern.test(lowerMessage)
    );

    if (matched) {
      console.log("Matched ordinal index:", ordinal.index);
      return ordinal.index;
    }
  }

  console.log("No ordinal index matched");
  return null;
};

const formatStrengths = (item) => {
  return (
    (item.ingredientDetails || [])
      .map((ing) => `${ing.name} ${ing.strength} ${ing.unit}`)
      .join(", ") || "N/A"
  );
};

const formatIngredients = (item) => {
  return (item.activeIngredients || []).join(", ") || "N/A";
};

const formatRouteForm = (item) => {
  const route = (item.routes || []).join(", ") || "N/A";
  const form = (item.dosageForms || []).join(", ") || "N/A";

  return `${route} / ${form}`;
};

const formatSchedule = (item) => {
  return (item.schedules || []).join(", ") || "N/A";
};

const classifyIntentNode = async (state) => {
  console.log("LangGraph classifyIntentNode called");

  const previousResults = state.previousResults || [];

  const classification = await classifyMedicationIntent({
    userMessage: state.userMessage,
    hasPreviousResults: previousResults.length > 0,
  });

  console.log("LangGraph intent classification:", classification);

  let intent = classification.intent;

  if (
    intent !== "new_search" &&
    intent !== "unknown" &&
    previousResults.length === 0
  ) {
    console.log(
      "Intent needs previous results, but no previous results exist. Switching to new_search."
    );

    intent = "new_search";
  }

  if (intent === "unknown") {
    intent = "new_search";
  }

  return {
    intent,
    intentReason: classification.reason,
    intentConfidence: classification.confidence,
  };
};

const loadMemoryNode = async (state) => {
  console.log("LangGraph loadMemoryNode called");

  const previousResults = getPreviousResultsFromMessages(state.recentMessages);

  return {
    previousResults,
  };
};

const filterNonPrescriptionNode = async (state) => {
  console.log("LangGraph filterNonPrescriptionNode called");

  const previousResults = state.previousResults || [];

  const filteredResults = previousResults.filter((item) => {
    const schedules = item.schedules || [];

    return schedules.some((schedule) => {
      const upperSchedule = String(schedule).toUpperCase();

      return (
        upperSchedule.includes("NON-PRESCRIPTION") ||
        upperSchedule.includes("NON PRESCRIPTION")
      );
    });
  });

  if (filteredResults.length === 0) {
    return {
      results: [],
      reply:
        "I could not find non-prescription products in the previous results. Try a new search by medication name, ingredient, or category.",
      nextStep: "try_another_search",
    };
  }

  return {
    results: filteredResults,
    reply: `I filtered the previous results and found ${filteredResults.length} non-prescription product option(s). These are educational database results only.`,
    nextStep: "show_medication_options",
  };
};

const compareProductsNode = async (state) => {
  console.log("LangGraph compareProductsNode called");

  const previousResults = state.previousResults || [];

  if (previousResults.length < 2) {
    return {
      results: [],
      reply:
        "I need at least two previous medication results to compare. Try searching for a medication or category first.",
      nextStep: "try_another_search",
    };
  }

  const first = previousResults[0];
  const second = previousResults[1];

  const reply = `
Here is a simple educational comparison of the first two products:

1. ${first.brandName}
DIN: ${first.din}
Ingredient(s): ${formatIngredients(first)}
Strengths listed in database: ${formatStrengths(first)}
Route/Form: ${formatRouteForm(first)}
Schedule: ${formatSchedule(first)}

2. ${second.brandName}
DIN: ${second.din}
Ingredient(s): ${formatIngredients(second)}
Strengths listed in database: ${formatStrengths(second)}
Route/Form: ${formatRouteForm(second)}
Schedule: ${formatSchedule(second)}

This is a product information comparison only, not a recommendation or personal dosage instruction.
`.trim();

  return {
    results: [first, second],
    reply,
    nextStep: "compare_products",
  };
};

const showStrengthsNode = async (state) => {
  console.log("LangGraph showStrengthsNode called");

  const previousResults = state.previousResults || [];

  if (previousResults.length === 0) {
    return {
      results: [],
      reply:
        "I need previous medication results before I can show product strengths. Try searching for a medication first.",
      nextStep: "try_another_search",
    };
  }

  const strengthLines = previousResults.slice(0, 5).map((item, index) => {
    return `${index + 1}. ${item.brandName} — ${formatStrengths(item)}`;
  });

  return {
    results: previousResults,
    reply: `Here are product strengths listed in the database for the previous results:\n\n${strengthLines.join(
      "\n"
    )}\n\nThese are database product strengths only, not personal dosage instructions.`,
    nextStep: "show_strengths",
  };
};

const selectProductNode = async (state) => {
  console.log("LangGraph selectProductNode called");

  const previousResults = state.previousResults || [];
  const selectedIndex = getOrdinalIndexFromMessage(state.userMessage);

  if (selectedIndex === null) {
    return {
      selectedProduct: null,
      results: previousResults,
      reply:
        "I could not tell which product you meant. Try saying 'add the first one', 'add the second one', or tap Add on a product card.",
      nextStep: "clarify_selection",
    };
  }

  const selectedProduct = previousResults[selectedIndex];

  if (!selectedProduct) {
    return {
      selectedProduct: null,
      results: previousResults,
      reply:
        "I could not find that product number in the previous results. Try selecting one of the visible product cards.",
      nextStep: "clarify_selection",
    };
  }

  return {
    selectedProduct,
    results: [selectedProduct],
    reply: `${selectedProduct.brandName} was selected from the previous results. It can be added to the demo cart for educational review. Prescription products require clinician/pharmacist review.`,
    nextStep: "select_product",
  };
};

const retrieveMedicationsNode = async (state) => {
  console.log("LangGraph retrieveMedicationsNode called");

  const results = await searchMedicationsByVector({
    query: state.userMessage,
    limit: state.limit || 5,
  });

  return {
    results,
    nextStep:
      results.length > 0 ? "show_medication_options" : "try_another_search",
  };
};

const generateAnswerNode = async (state) => {
  console.log("LangGraph generateAnswerNode called");

  const reply = await generateMedicationRagReply({
    userMessage: state.userMessage,
    results: state.results,
    recentMessages: state.recentMessages,
  });

  return {
    reply,
  };
};

const safetyCheckNode = async (state) => {
  console.log("LangGraph safetyCheckNode called");

  const safetyResult = await checkMedicationReplySafety({
    userMessage: state.userMessage,
    assistantReply: state.reply || "",
    intent: state.intent,
  });

  return {
    reply: safetyResult.rewrittenReply,
    safetyPassed: safetyResult.safe,
    safetyRiskLevel: safetyResult.riskLevel,
    safetyIssues: safetyResult.issues,
    safetyNotice:
      "Educational demo only. This app does not diagnose, prescribe, recommend personal dosage, or fulfill medication orders.",
  };
};

const routeByIntent = (state) => {
  console.log("LangGraph routeByIntent called");
  console.log("Intent:", state.intent);

  if (state.intent === "filter_non_prescription") {
    return "filterNonPrescription";
  }

  if (state.intent === "compare_products") {
    return "compareProducts";
  }

  if (state.intent === "show_strengths") {
    return "showStrengths";
  }

  if (state.intent === "select_product") {
    return "selectProduct";
  }

  return "retrieveMedications";
};

const workflow = new StateGraph(MedicationChatState)
  .addNode("loadMemory", loadMemoryNode)
  .addNode("classifyIntent", classifyIntentNode)
  .addNode("retrieveMedications", retrieveMedicationsNode)
  .addNode("generateAnswer", generateAnswerNode)
  .addNode("filterNonPrescription", filterNonPrescriptionNode)
  .addNode("compareProducts", compareProductsNode)
  .addNode("showStrengths", showStrengthsNode)
  .addNode("selectProduct", selectProductNode)
  .addNode("safetyCheck", safetyCheckNode)
  .addEdge(START, "loadMemory")
  .addEdge("loadMemory", "classifyIntent")
  .addConditionalEdges("classifyIntent", routeByIntent, {
    filterNonPrescription: "filterNonPrescription",
    compareProducts: "compareProducts",
    showStrengths: "showStrengths",
    selectProduct: "selectProduct",
    retrieveMedications: "retrieveMedications",
  })
  .addEdge("filterNonPrescription", "safetyCheck")
  .addEdge("compareProducts", "safetyCheck")
  .addEdge("showStrengths", "safetyCheck")
  .addEdge("selectProduct", "safetyCheck")
  .addEdge("retrieveMedications", "generateAnswer")
  .addEdge("generateAnswer", "safetyCheck")
  .addEdge("safetyCheck", END);

export const medicationChatGraph = workflow.compile();
