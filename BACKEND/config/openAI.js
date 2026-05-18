import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY in .env");
  process.exit(1);
}

export const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
});

export const EMBEDDING_MODEL = "text-embedding-3-small";