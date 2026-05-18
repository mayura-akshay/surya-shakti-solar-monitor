import express from "express";
import path from "path";
import { Resend } from "resend";
import cors from "cors";
import { GoogleGenAI, SchemaType } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Ensure process.env is read
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const genAI = process.env.GEMINI_API_KEY ? new GoogleGenAI(process.env.GEMINI_API_KEY) : null;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cors());

  // API route for AI Insights
  app.post("/api/insights", async (req, res) => {
    try {
      if (!genAI) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server." });
      }

      const { prompt } = req.body;
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 1.0,
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              tips: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
              projection: { type: SchemaType.STRING },
              nextMonthSavings: { type: SchemaType.NUMBER },
              nextYearSavings: { type: SchemaType.NUMBER },
            },
            required: ["tips", "projection", "nextMonthSavings", "nextYearSavings"],
          },
        },
      });

      const responseText = result.response.text();
      res.status(200).json(JSON.parse(responseText));
    } catch (error: any) {
      console.error("AI Insights Error:", error);
      res.status(500).json({ error: error.message || "Failed to generate AI insights" });
    }
  });

  // API route for AI Chat
  app.post("/api/chat", async (req, res) => {
    try {
      if (!genAI) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server." });
      }

      const { message, history, context } = req.body;
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prof = context?.userProfile;
      const currentWeather = context?.currentWeather || "Unknown";
      const recentLogs = context?.recentLogs?.map((l: any) =>
        `Date: ${l.date}, Generated: ${l.generationKwh}kWh, Consumed: ${l.consumptionKwh}kWh, Weather: ${l.weatherStr}`
      ).join('\n') || "No logs available.";

      const systemPrompt = `
You are SuryaShakti AI, an expert solar energy assistant.
User Context:
- System Size: ${prof?.systemSizeKw || 0} kW
- Energy Tariff: ${prof?.energyTariff || 0} per kWh
- Consumption Goal: ${prof?.consumptionGoalKwh || 0} kWh
- Current Weather: ${currentWeather}

Recent Energy Logs:
${recentLogs}

Instructions:
- Provide insights and tips to save energy.
- Use rich Markdown formatting.
- If asked to log data, ensure values for generation and consumption are provided.
- If asked to export, offer CSV or PDF.
- Always return a JSON response with 'message' and 'quickReplies'.
`;

      const result = await model.generateContent({
        contents: [
          { role: "user", parts: [{ text: systemPrompt }] },
          ...history.map((h: any) => ({
            role: h.role === 'user' ? 'user' : 'model',
            parts: [{ text: h.text }]
          })),
          { role: "user", parts: [{ text: message }] }
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              message: { type: SchemaType.STRING },
              quickReplies: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
              actionCall: {
                type: SchemaType.OBJECT,
                properties: {
                  action: { type: SchemaType.STRING },
                  generationKwh: { type: SchemaType.NUMBER },
                  consumptionKwh: { type: SchemaType.NUMBER }
                }
              }
            },
            required: ["message"]
          }
        }
      });

      const responseText = result.response.text();
      res.status(200).json(JSON.parse(responseText));
    } catch (error: any) {
      console.error("AI Chat Error:", error);
      res.status(500).json({ error: error.message || "Failed to generate AI response" });
    }
  });

  // API route for sending email
  app.post("/api/send-report", async (req, res) => {
    try {
      if (!resend) {
        return res.status(500).json({ error: "RESEND_API_KEY is not configured on the server." });
      }

      const { toEmail, subject, body } = req.body;

      if (!toEmail || !subject || !body) {
        return res.status(400).json({ error: "Missing required fields (toEmail, subject, body)." });
      }

      const { data, error } = await resend.emails.send({
        // For Resend free tier, you can only send from a verified domain or "onboarding@resend.dev"
        from: "Solar Savings <onboarding@resend.dev>",
        to: toEmail,
        subject: subject,
        text: body,
      });

      if (error) {
        console.error("Resend API Error:", error);
        return res.status(400).json({ error: error.message });
      }

      res.status(200).json({ success: true, data });
    } catch (error: any) {
      console.error("Error sending email:", error);
      res.status(500).json({ error: error.message || "Failed to send email" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
