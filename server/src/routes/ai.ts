import { Router, type Request, type Response } from "express";

export const aiRouter = Router();

function safeExtractJson(rawText: string): any {
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = stripped.indexOf("{");
  const end = stripped.lastIndexOf("}");
  const slice = start !== -1 && end > start ? stripped.slice(start, end + 1) : stripped;
  return JSON.parse(slice);
}

const SKETCH_VISION_SYSTEM = `You are a Principal Systems Architect converting a hand-drawn paper or whiteboard diagram into structured FlowBuilder JSON.
Read EVERY handwritten label, oval, diamond, cylinder, arrow, and branch condition carefully (English, Hindi, Hinglish).
Return ONLY valid JSON with:
{
  "name": "Diagram Title",
  "description": "One-sentence summary",
  "caller": { "name": "Customer", "phone": "+91 72900 80900", "tier": "AI Flow" },
  "nodes": [
    { "id": "n1", "title": "1. Title", "subtitle": "Details", "kind": "pill|card|decision|database|predefined|document|manualinput|process", "accent": "blue|green|amber|crimson|pink|neutral", "icon": "emoji", "metric": "short SLA", "callRole": "system|bot|customer|agent", "callDialog": "Spoken line or log" }
  ],
  "edges": [
    { "source": "n1", "target": "n2", "label": "Optional branch", "tone": "positive|negative|warning|neutral" }
  ]
}`;

aiRouter.get("/status", (_req: Request, res: Response) => {
  res.json({
    providers: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      openai: Boolean(process.env.OPENAI_API_KEY),
    },
  });
});

aiRouter.post("/sketch-to-flow", async (req: Request, res: Response) => {
  try {
    const { imageDataUrl, contextHint } = req.body || {};
    if (typeof imageDataUrl !== "string" || !imageDataUrl.startsWith("data:image/")) {
      res.status(400).json({ error: "Valid imageDataUrl (base64 data URI) is required." });
      return;
    }

    const match = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      res.status(400).json({ error: "Malformed image data URL." });
      return;
    }
    const mimeType = match[1];
    const base64Data = match[2];
    const userPrompt = contextHint
      ? `Extra context / handwriting hint: ${String(contextHint)}`
      : "Extract this hand-drawn flowchart accurately into JSON.";

    if (process.env.GEMINI_API_KEY) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        process.env.GEMINI_API_KEY
      )}`;
      const upstream = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: `${SKETCH_VISION_SYSTEM}\n\n${userPrompt}` },
                { inline_data: { mime_type: mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!upstream.ok) {
        const msg = await upstream.text().catch(() => "");
        res.status(502).json({ error: `Gemini Vision error (${upstream.status}): ${msg.slice(0, 200)}` });
        return;
      }

      const payload: any = await upstream.json();
      const raw = payload?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      const parsed = safeExtractJson(raw);
      res.json({ spec: parsed, provider: "gemini" });
      return;
    }

    if (process.env.OPENAI_API_KEY) {
      const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.15,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SKETCH_VISION_SYSTEM },
            {
              role: "user",
              content: [
                { type: "text", text: userPrompt },
                { type: "image_url", image_url: { url: imageDataUrl, detail: "high" } },
              ],
            },
          ],
        }),
      });

      if (!upstream.ok) {
        const msg = await upstream.text().catch(() => "");
        res.status(502).json({ error: `OpenAI Vision error (${upstream.status}): ${msg.slice(0, 200)}` });
        return;
      }

      const payload: any = await upstream.json();
      const raw = payload?.choices?.[0]?.message?.content || "{}";
      const parsed = safeExtractJson(raw);
      res.json({ spec: parsed, provider: "openai" });
      return;
    }

    res.status(501).json({
      error:
        "No server Vision API key configured (set GEMINI_API_KEY or OPENAI_API_KEY), or select Gemini/OpenAI key in the modal.",
    });
  } catch (err: any) {
    console.error("Sketch-to-Flow Error:", err);
    res.status(500).json({ error: err?.message || "Failed to analyze sketch image." });
  }
});
