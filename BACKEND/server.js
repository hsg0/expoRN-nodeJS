import express from "express";
import dotenv from "dotenv";
import chatRouter from "./routes/chatRoutes.js";
import medicationRouter from "./routes/medicationRoutes.js";
import { connectToMongoDB } from "./config/mongoDB.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4020;

app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Rx AI backend is running",
  });
});

app.use("/api/chat", chatRouter);
app.use("/api/medications", medicationRouter);

const startServer = async () => {
  try {
    await connectToMongoDB();

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
