import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// ✅ Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ✅ In-memory conversation store (per session)
const sessions = {};

// 🧠 Fetch chat history
app.get("/history", (req, res) => {
  const { sessionId } = req.query;

  if (!sessionId) {
    return res.status(400).json({ error: "Missing sessionId" });
  }

  const conv = sessions[sessionId] || [];
  res.json({ messages: conv });
});

// 💬 Handle chat messages
app.post("/chat", async (req, res) => {
  try {
    const { sessionId, message } = req.body;

    if (!sessionId || !message) {
      return res.status(400).json({ error: "Missing sessionId or message" });
    }

    // Initialize conversation if new
    if (!sessions[sessionId]) {
      sessions[sessionId] = [
        { role: "system", content: "You are Lexi, a friendly, helpful AI assistant who speaks naturally and supports voice input/output interactions." },
      ];
    }

    // Add user's message
    sessions[sessionId].push({ role: "user", content: message });

    // Generate AI response
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini", // ✅ compact, fast model
      messages: sessions[sessionId],
    });

    const reply = completion.choices?.[0]?.message?.content?.trim() || "Sorry, I couldn't think of a reply.";

    // Add Lexi's reply to session
    sessions[sessionId].push({ role: "assistant", content: reply });

    res.json({ reply });
  } catch (err) {
    console.error("Error during /chat:", err.message);
    res.status(500).json({ error: "⚠️ Error connecting to OpenAI. Please check your API key or network." });
  }
});

// 🔄 Reset conversation
app.post("/reset", (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: "Missing sessionId" });
  }

  delete sessions[sessionId];
  res.json({ message: "✅ Conversation reset successfully" });
});

// 🚀 Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Lexi backend running on port ${PORT}`);
});
