import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 8787;
const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

if (!API_KEY) {
  console.warn(
    "\n⚠️  No ANTHROPIC_API_KEY found.\n" +
      "   Copy .env.example to .env and add your key from https://console.anthropic.com/settings/keys\n" +
      "   Recipe generation and shopping lists will fail until you do.\n"
  );
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// The only endpoint the frontend calls for AI features. It forwards a
// prompt + system message to Anthropic and returns just the text —
// the browser never sees the API key.
app.post("/api/claude", async (req, res) => {
  const { prompt, system } = req.body || {};
  if (!prompt) {
    return res.status(400).json({ error: "Missing prompt" });
  }
  if (!API_KEY) {
    return res.status(500).json({ error: "Server is missing ANTHROPIC_API_KEY. See .env.example." });
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1400,
        system,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Anthropic API error:", response.status, errText);
      return res.status(502).json({ error: `Anthropic API error (${response.status})` });
    }

    const data = await response.json();
    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");

    res.json({ text });
  } catch (err) {
    console.error("Server error calling Anthropic:", err);
    res.status(500).json({ error: "Failed to reach Anthropic API" });
  }
});

// In production, serve the built frontend (npm run build) from /dist
// so the whole app — UI and API — runs from this one server/port.
const distPath = path.join(__dirname, "..", "dist");
app.use(express.static(distPath));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(distPath, "index.html"), (err) => {
    if (err) next();
  });
});

app.listen(PORT, () => {
  console.log(`ScanSnack server running at http://localhost:${PORT}`);
});
