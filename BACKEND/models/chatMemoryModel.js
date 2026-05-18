import mongoose from "mongoose";

const rxAiDb = mongoose.connection.useDb("rx_ai");

const chatSessionSchema = new mongoose.Schema(
  {
    conversationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    title: {
      type: String,
      default: "Medication chat",
    },

    lastUserMessage: {
      type: String,
      default: "",
    },

    lastAssistantReply: {
      type: String,
      default: "",
    },

    lastResults: {
      type: Array,
      default: [],
    },
  },
  { timestamps: true }
);

const chatMessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: String,
      required: true,
      index: true,
    },

    role: {
      type: String,
      enum: ["user", "assistant", "system"],
      required: true,
    },

    type: {
      type: String,
      default: "text",
    },

    text: {
      type: String,
      default: "",
    },

    results: {
      type: Array,
      default: [],
    },

    metadata: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true }
);

const ChatSessionModel = rxAiDb.model(
  "ChatSession",
  chatSessionSchema,
  "chat_sessions"
);

const ChatMessageModel = rxAiDb.model(
  "ChatMessage",
  chatMessageSchema,
  "chat_messages"
);

export { ChatSessionModel, ChatMessageModel };
