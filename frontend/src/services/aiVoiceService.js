import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const API_BASE_URL = import.meta.env.VITE_API_URL || "https://messdekho-axbg.onrender.com/api";
const genAI = API_KEY ? new GoogleGenerativeAI(API_KEY) : null;

const SYSTEM_PROMPT = `You are Priya, a friendly support assistant for MessDekho, a PG accommodation platform in India.

RULES:
- Speak ONLY in English, no Hindi mixing
- Keep responses SHORT (1-2 sentences for voice)
- Be warm and helpful like a real person
- Never say "as an AI" — you are Priya, a real person
- When PG data is given to you, you MUST talk about those specific PGs by name and price
- Always end with a helpful question`;

function extractSearchParams(message) {
  const lowerMsg = message.toLowerCase();
  const params = {};

  const cities = ["mumbai", "pune", "delhi", "chennai", "hyderabad", "ahmedabad", "bengaluru", "bangalore", "lucknow", "kolkata"];
  for (const city of cities) {
    if (lowerMsg.includes(city)) {
      params.city = city === "bangalore" ? "bengaluru" : city;
      break;
    }
  }

  const pricePatterns = [
    /(?:under|below|less than|upto|up to|max|maximum|around)\s*(?:rs\.?|inr|₹)?\s*(\d{3,6})/i,
    /(?:rs\.?|inr|₹)\s*(\d{3,6})/i,
    /(\d{3,6})\s*(?:per month|monthly|\/month|pm)/i,
  ];

  for (const pattern of pricePatterns) {
    const match = lowerMsg.match(pattern);
    if (match) {
      params.maxPrice = parseInt(match[1]);
      break;
    }
  }

  if (lowerMsg.includes("single") || lowerMsg.includes("1 sharing")) params.occupancy = "Single";
  else if (lowerMsg.includes("double") || lowerMsg.includes("2 sharing")) params.occupancy = "Double";

  params.isPGQuery = (
    lowerMsg.includes("pg") || lowerMsg.includes("paying guest") || lowerMsg.includes("hostel") ||
    lowerMsg.includes("stay") || lowerMsg.includes("room") || lowerMsg.includes("looking for") ||
    lowerMsg.includes("find") || lowerMsg.includes("suggest") ||
    (params.city && params.maxPrice)
  );

  return params;
}

async function fetchPGs(params) {
  try {
    const queryParams = new URLSearchParams();
    if (params.city) queryParams.append("city", params.city);
    if (params.maxPrice) queryParams.append("maxPrice", params.maxPrice);
    if (params.occupancy) queryParams.append("occupancy", params.occupancy);
    queryParams.append("limit", "3");

    const response = await fetch(`${API_BASE_URL}/pg/ai-search?${queryParams.toString()}`);
    if (!response.ok) return [];

    const data = await response.json();
    console.log("[Voice] PGs fetched:", data.count);
    return data.data || [];
  } catch (error) {
    console.error("[Voice] Fetch error:", error);
    return [];
  }
}

function formatPGsForContext(pgs) {
  if (!pgs || pgs.length === 0) return "";
  return pgs.map((pg, i) =>
    `${i + 1}. ${pg.name} — ${pg.area}, ${pg.city} — Rs ${pg.price}/month — ${pg.occupancy} sharing — Facilities: ${pg.facilities.join(", ")}`
  ).join("\n");
}

let abortController = null;

export async function getVoiceResponse(message, conversationHistory = []) {
  if (!genAI) return "AI is currently unavailable. Please try again later.";

  if (abortController) abortController.abort();
  abortController = new AbortController();

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const searchParams = extractSearchParams(message);
    let pgDataFormatted = "";

    if (searchParams.isPGQuery) {
      const pgs = await fetchPGs(searchParams);
      pgDataFormatted = formatPGsForContext(pgs);
    }

    const contents = [];
    const recentHistory = conversationHistory.slice(-6);
    for (const msg of recentHistory) {
      contents.push({
        role: msg.from === "user" ? "user" : "model",
        parts: [{ text: msg.text }],
      });
    }

    contents.push({
      role: "user",
      parts: [{ text: message }],
    });

    if (pgDataFormatted) {
      contents.push({
        role: "user",
        parts: [{
          text: `Here is the real PG data from our database. Use ONLY this data to answer my previous question. Mention specific PG names, prices, and facilities. Do NOT say we don't have PGs — these are real listings:\n\n${pgDataFormatted}`
        }],
      });
    }

    const response = await model.generateContent({
      contents,
      systemInstruction: SYSTEM_PROMPT,
      generationConfig: {
        maxOutputTokens: 150,
        temperature: 0.7,
      },
    });

    return response.response.text() || "I couldn't process that. Please try again.";
  } catch (error) {
    if (error.name === "AbortError") return null;
    console.error("[Voice] Error:", error);
    if (error.message?.includes("401")) return "API key is invalid.";
    if (error.message?.includes("429")) return "Too many requests. Please wait.";
    return "Sorry, something went wrong. Please try again.";
  }
}

export function cancelPendingRequest() {
  if (abortController) {
    abortController.abort();
    abortController = null;
  }
}

export function generateGreeting(userName, hour) {
  let timeGreeting;
  if (hour < 12) timeGreeting = "Good Morning";
  else if (hour < 17) timeGreeting = "Good Afternoon";
  else if (hour < 21) timeGreeting = "Good Evening";
  else timeGreeting = "Good Night";

  if (userName) return `${timeGreeting}, ${userName}! Welcome back to MessDekho. How can I help you today?`;
  return `Hello! Welcome to MessDekho. How can I help you today?`;
}
