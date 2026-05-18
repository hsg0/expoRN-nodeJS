import express from "express";
import {
  medicationChatController,
  getMedicationChatHistoryController,
} from "../controllers/chatMedicationController.js";

const chatRouter = express.Router();

chatRouter.post("/medication", medicationChatController);
chatRouter.get(
  "/medication/:conversationId/history",
  getMedicationChatHistoryController
);

export default chatRouter;
