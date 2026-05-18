import {
  ChatSessionModel,
  ChatMessageModel,
} from "../models/chatMemoryModel.js";

export const createOrUpdateChatSession = async ({
  conversationId,
  lastUserMessage = "",
  lastAssistantReply = "",
  lastResults = [],
}) => {
  console.log("createOrUpdateChatSession called");
  console.log("conversationId:", conversationId);

  const session = await ChatSessionModel.findOneAndUpdate(
    { conversationId },
    {
      $set: {
        lastUserMessage,
        lastAssistantReply,
        lastResults,
      },
      $setOnInsert: {
        conversationId,
        title: "Medication chat",
      },
    },
    {
      new: true,
      upsert: true,
    }
  );

  console.log("Chat session saved:", session.conversationId);

  return session;
};

export const saveChatMessage = async ({
  conversationId,
  role,
  type = "text",
  text = "",
  results = [],
  metadata = {},
}) => {
  console.log("saveChatMessage called");
  console.log("conversationId:", conversationId);
  console.log("role:", role);

  const message = await ChatMessageModel.create({
    conversationId,
    role,
    type,
    text,
    results,
    metadata,
  });

  console.log("Chat message saved:", message._id.toString());

  return message;
};

export const getRecentChatMessages = async ({
  conversationId,
  limit = 10,
}) => {
  console.log("getRecentChatMessages called");
  console.log("conversationId:", conversationId);

  const messages = await ChatMessageModel.find({ conversationId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return messages.reverse();
};

export const getChatSession = async ({ conversationId }) => {
  console.log("getChatSession called");
  console.log("conversationId:", conversationId);

  const session = await ChatSessionModel.findOne({ conversationId }).lean();

  return session;
};
