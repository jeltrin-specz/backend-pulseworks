// Google Gemini client (official @google/genai SDK).
// The client is created lazily so the server can start even without a key.
import { GoogleGenAI } from "@google/genai";

let client = null;

export const getGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!client) client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
};
