import {
  createOrUpdateChatSession,
  saveChatMessage,
  getRecentChatMessages,
} from "../services/chatMemoryService.js";
import { medicationChatGraph } from "../graphs/medicationChatGraph.js";

export const medicationChatController = async (req, res) => {
  try {
    console.log("POST /api/chat/medication called");
    console.log("Request body:", req.body);

    const {
      conversationId = "demo-conversation",
      message,
      limit = 5,
    } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    const cleanMessage = message.trim();

    const recentMessages = await getRecentChatMessages({
      conversationId,
      limit: 10,
    });

    await saveChatMessage({
      conversationId,
      role: "user",
      type: "text",
      text: cleanMessage,
    });

    const graphResult = await medicationChatGraph.invoke({
      conversationId,
      userMessage: cleanMessage,
      recentMessages,
      limit,
    });

    console.log("medicationChatGraph result:", graphResult);

    const results = graphResult.results || [];
    const reply = graphResult.reply || "";
    const nextStep = graphResult.nextStep || "new_search";
    const selectedProduct = graphResult.selectedProduct || null;
    const safetyNotice =
      graphResult.safetyNotice ||
      "Educational demo only. This app does not diagnose, prescribe, recommend personal dosage, or fulfill medication orders.";

    await saveChatMessage({
      conversationId,
      role: "assistant",
      type: "medication_results",
      text: reply,
      results,
      metadata: {
        nextStep,
        resultCount: results.length,
        selectedProduct,
        intent: graphResult.intent,
        intentReason: graphResult.intentReason,
        intentConfidence: graphResult.intentConfidence,
        safetyPassed: graphResult.safetyPassed,
        safetyRiskLevel: graphResult.safetyRiskLevel,
        safetyIssues: graphResult.safetyIssues,
        usedLangGraph: true,
      },
    });

    await createOrUpdateChatSession({
      conversationId,
      lastUserMessage: cleanMessage,
      lastAssistantReply: reply,
      lastResults: results,
    });

    return res.status(200).json({
      success: true,
      conversationId,
      userMessage: cleanMessage,
      intent: graphResult.intent,
      intentReason: graphResult.intentReason,
      intentConfidence: graphResult.intentConfidence,
      reply,
      nextStep,
      count: results.length,
      results,
      selectedProduct,
      safetyPassed: graphResult.safetyPassed,
      safetyRiskLevel: graphResult.safetyRiskLevel,
      safetyIssues: graphResult.safetyIssues,
      safetyNotice,
    });
  } catch (error) {
    console.error("Medication chat failed:", error);

    return res.status(500).json({
      success: false,
      message: "Medication chat failed",
      error: error.message,
    });
  }
};

export const getMedicationChatHistoryController = async (req, res) => {
  try {
    console.log("GET /api/chat/medication/:conversationId/history called");

    const { conversationId } = req.params;

    if (!conversationId) {
      return res.status(400).json({
        success: false,
        message: "conversationId is required",
      });
    }

    const messages = await getRecentChatMessages({
      conversationId,
      limit: 50,
    });

    return res.status(200).json({
      success: true,
      conversationId,
      count: messages.length,
      messages,
    });
  } catch (error) {
    console.error("Get medication chat history failed:", error);

    return res.status(500).json({
      success: false,
      message: "Get medication chat history failed",
      error: error.message,
    });
  }
};
