import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("403")) {
    return {
      status: 403,
      message:
        "Gemini API key is missing or invalid. Please check your GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "Rate limit or quota reached for the Gemini API. Please wait a moment and try again, or select a billing-enabled key in Settings > Secrets.",
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message: "Requested Gemini model was not found. Please try again later.",
    };
  }
  return {
    status: 500,
    message: raw || "An unexpected error occurred while communicating with Gemini.",
  };
}

function sanitizeSvg(rawSvg: string, width: number, height: number): string {
  let cleaned = (rawSvg || "").trim();
  const svgMatch = cleaned.match(/<svg[\s\S]*<\/svg>/i);
  if (svgMatch) {
    cleaned = svgMatch[0];
  } else {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#111624"/></svg>`;
  }

  // Strip dangerous elements and event handlers before sending to browser
  cleaned = cleaned
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object[\s\S]*?<\/object>/gi, "")
    .replace(/<embed[\s\S]*?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(?:href|xlink:href)\s*=\s*["']\s*javascript:[^"']*["']/gi, "")
    .replace(/url\(\s*["']?\s*https?:[^)]*\)/gi, "");

  if (!/xmlns\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(
      /<svg/i,
      `<svg xmlns="http://www.w3.org/2000/svg"`
    );
  }
  if (!/viewBox\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(
      /<svg/i,
      `<svg viewBox="0 0 ${width} ${height}"`
    );
  }
  return cleaned;
}

function parseAspectRatioDimensions(ratio: string): { width: number; height: number } {
  switch (ratio) {
    case "16:9":
      return { width: 1280, height: 720 };
    case "4:3":
      return { width: 1200, height: 900 };
    case "9:16":
      return { width: 720, height: 1280 };
    case "1:1":
    default:
      return { width: 1024, height: 1024 };
  }
}

const VALID_VOICES = new Set(["Kore", "Puck", "Charon", "Fenrir", "Zephyr"]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  // Health check
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  // 1. AI Chat & Voice Conversation
  app.post("/api/chat", async (req: Request, res: Response) => {
    try {
      const { message, history = [], language = "Hindi", mode = "chat" } = req.body ?? {};
      if (typeof message !== "string" || !message.trim()) {
        res.status(400).json({ error: "Please provide a message." });
        return;
      }

      const langInstruction =
        language === "Hindi"
          ? "Reply primarily in natural, clear Hindi (Devanagari script). Keep technical terms or code readable when appropriate."
          : "Reply in clear, helpful English.";

      const modeInstruction =
        mode === "voice"
          ? "You are LAIGARBOY07 STUDIO AI Voice Assistant. Keep answers concise, conversational, and pleasant to listen to aloud (2 to 4 sentences unless asked for more). Avoid markdown tables or long bullet symbols."
          : "You are LAIGARBOY07 STUDIO AI, an intelligent personal creative and engineering assistant. Give clear, accurate, well-structured answers. Format code inside fenced markdown blocks with language names.";

      const sanitizedHistory = Array.isArray(history)
        ? history
            .filter(
              (item): item is { role: string; text: string } =>
                item &&
                typeof item.text === "string" &&
                item.text.trim().length > 0 &&
                (item.role === "user" || item.role === "assistant")
            )
            .slice(-16)
            .map((item) => ({
              role: item.role === "user" ? "user" : "model",
              parts: [{ text: item.text }],
            }))
        : [];

      const contents = [
        ...sanitizedHistory,
        { role: "user", parts: [{ text: message.trim() }] },
      ];

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents,
        config: {
          systemInstruction: `${modeInstruction} ${langInstruction}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: "No response received from Gemini." });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Code Generator
  app.post("/api/code", async (req: Request, res: Response) => {
    try {
      const {
        prompt,
        targetLanguage = "TypeScript",
        uiLanguage = "Hindi",
      } = req.body ?? {};

      if (typeof prompt !== "string" || !prompt.trim()) {
        res.status(400).json({ error: "Please describe the code you want to generate." });
        return;
      }

      const explanationLang =
        uiLanguage === "Hindi"
          ? "Write the explanation and usage notes in natural Hindi (Devanagari)."
          : "Write the explanation and usage notes in clear English.";

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Generate clean, production-ready ${targetLanguage} code for this request:\n\n${prompt.trim()}\n\nIf the target language is HTML/CSS or the request builds a visual web component/page that can run standalone in HTML, also include a self-contained runnable previewHtml string (with inline CSS/JS, no external CDNs required). Otherwise leave previewHtml as an empty string.`,
        config: {
          systemInstruction: `You are LAIGARBOY07 STUDIO AI Code Generator. Produce idiomatic, bug-free, well-commented code. ${explanationLang}`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "Short descriptive title" },
              filename: {
                type: Type.STRING,
                description: "Suggested filename with extension (e.g. app.tsx, script.py, index.html)",
              },
              language: { type: Type.STRING, description: "Programming language identifier" },
              code: { type: Type.STRING, description: "Complete generated source code" },
              explanation: {
                type: Type.STRING,
                description: "Concise overview of how the code works and how to run it",
              },
              previewHtml: {
                type: Type.STRING,
                description: "Optional standalone HTML document for live browser preview, or empty string",
              },
            },
            required: ["title", "filename", "language", "code", "explanation", "previewHtml"],
          },
        },
      });

      const rawText = (response.text ?? "").trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Vector Image Studio (Rich SVG Illustration + Refined Prompt)
  app.post("/api/image", async (req: Request, res: Response) => {
    try {
      const {
        prompt,
        style = "Editorial Vector",
        aspectRatio = "1:1",
        uiLanguage = "Hindi",
      } = req.body ?? {};

      if (typeof prompt !== "string" || !prompt.trim()) {
        res.status(400).json({ error: "Please describe the image you want to create." });
        return;
      }

      const { width, height } = parseAspectRatioDimensions(String(aspectRatio));
      const noteLang =
        uiLanguage === "Hindi"
          ? "Write the title and designNotes in natural Hindi."
          : "Write the title and designNotes in clear English.";

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Create a striking, high-craft layered SVG vector illustration for: "${prompt.trim()}".
Style direction: ${style}.
Canvas dimensions: viewBox="0 0 ${width} ${height}" width="${width}" height="${height}".

SVG Craft Requirements:
- Use rich layered composition: atmospheric background gradients (<linearGradient>, <radialGradient>), crisp geometric/organic <path>, <circle>, <ellipse>, <polygon>, <rect>, depth shadows, lighting highlights, and cohesive visual storytelling.
- Aim for 25 to 60 carefully placed SVG elements so the artwork looks like a gallery-grade vector illustration, never a basic stick figure.
- Strictly self-contained pure SVG: NO external URLs, NO <script>, NO <foreignObject>, NO event attributes.
- Return a 5-color hex palette used in the artwork and an expanded art-direction prompt.`,
        config: {
          systemInstruction: `You are LAIGARBOY07 STUDIO AI Vector Illustrator. Craft expressive, museum-quality SVG illustrations. ${noteLang}`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "Creative artwork title" },
              designNotes: {
                type: Type.STRING,
                description: "Short 1-2 sentence description of the composition and visual choices",
              },
              refinedPrompt: {
                type: Type.STRING,
                description: "Expanded studio art-direction prompt",
              },
              palette: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "4 to 5 hex color codes used in the artwork",
              },
              svg: {
                type: Type.STRING,
                description: "Complete valid self-contained <svg>...</svg> markup",
              },
            },
            required: ["title", "designNotes", "refinedPrompt", "palette", "svg"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      const safeSvg = sanitizeSvg(parsed.svg, width, height);

      res.json({
        title: parsed.title || "Untitled Artwork",
        designNotes: parsed.designNotes || "",
        refinedPrompt: parsed.refinedPrompt || prompt.trim(),
        palette: Array.isArray(parsed.palette) ? parsed.palette.slice(0, 6) : [],
        aspectRatio,
        style,
        width,
        height,
        svg: safeSvg,
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Animated Storyboard Video Studio
  app.post("/api/video", async (req: Request, res: Response) => {
    try {
      const {
        prompt,
        aspectRatio = "16:9",
        mood = "Cinematic",
        uiLanguage = "Hindi",
      } = req.body ?? {};

      if (typeof prompt !== "string" || !prompt.trim()) {
        res.status(400).json({ error: "Please describe the video you want to direct." });
        return;
      }

      const { width, height } = parseAspectRatioDimensions(
        aspectRatio === "9:16" ? "9:16" : "16:9"
      );
      const narrationLang =
        uiLanguage === "Hindi"
          ? "Write title, summary, scene titles, and voiceover narration in natural, expressive Hindi (Devanagari)."
          : "Write title, summary, scene titles, and voiceover narration in vivid, cinematic English.";

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Direct a cohesive 4-scene animated storyboard film for: "${prompt.trim()}".
Visual Mood: ${mood}.
Frame size for every scene SVG: viewBox="0 0 ${width} ${height}" width="${width}" height="${height}".

For each of the 4 scenes:
- Give it a distinct camera progression (establishing shot, mid action, dramatic detail, finale).
- Set cameraMotion to one of: "zoom-in", "zoom-out", "pan-left", "pan-right".
- Set durationSec between 4 and 6 seconds.
- Write a compelling 1-2 sentence voiceover narration line.
- Create a rich, detailed self-contained <svg> frame (with gradients, atmospheric lighting, foreground/midground/background layers, NO <script> or external URLs).`,
        config: {
          systemInstruction: `You are LAIGARBOY07 STUDIO AI Film Director & Storyboard Artist. ${narrationLang}`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sceneNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    durationSec: { type: Type.INTEGER },
                    cameraMotion: { type: Type.STRING },
                    narration: { type: Type.STRING },
                    visualNotes: { type: Type.STRING },
                    svg: { type: Type.STRING },
                  },
                  required: [
                    "sceneNumber",
                    "title",
                    "durationSec",
                    "cameraMotion",
                    "narration",
                    "visualNotes",
                    "svg",
                  ],
                },
              },
            },
            required: ["title", "summary", "scenes"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      const scenes = Array.isArray(parsed.scenes)
        ? parsed.scenes.slice(0, 4).map((scene: Record<string, unknown>, idx: number) => ({
            sceneNumber: Number(scene.sceneNumber) || idx + 1,
            title: String(scene.title || `Scene ${idx + 1}`),
            durationSec: Math.min(8, Math.max(3, Number(scene.durationSec) || 5)),
            cameraMotion: ["zoom-in", "zoom-out", "pan-left", "pan-right"].includes(
              String(scene.cameraMotion)
            )
              ? String(scene.cameraMotion)
              : "zoom-in",
            narration: String(scene.narration || ""),
            visualNotes: String(scene.visualNotes || ""),
            svg: sanitizeSvg(String(scene.svg || ""), width, height),
          }))
        : [];

      res.json({
        title: parsed.title || "Untitled Storyboard",
        summary: parsed.summary || "",
        mood,
        aspectRatio: aspectRatio === "9:16" ? "9:16" : "16:9",
        width,
        height,
        scenes,
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 5. Text-to-Speech (Gemini 3.8 Flash Lite TTS via v1beta)
  app.post("/api/tts", async (req: Request, res: Response) => {
    try {
      const { text, voice = "Kore", language = "Hindi" } = req.body ?? {};
      if (typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: "Text is required for speech synthesis." });
        return;
      }

      const selectedVoice = VALID_VOICES.has(String(voice)) ? String(voice) : "Kore";
      const cleanText = text.replace(/```[\s\S]*?```/g, "").replace(/[*#_`]/g, "").trim().slice(0, 1400);

      if (!cleanText) {
        res.status(400).json({ error: "No speakable text provided." });
        return;
      }

      const styleNote =
        language === "Hindi"
          ? "Warm, clear, natural Hindi assistant voice"
          : "Warm, articulate, friendly studio assistant voice";

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: styleNote,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: "Speech audio could not be generated." });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: "audio/wav",
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 6. Audio Transcription (Gemini 3.5 Transcribe)
  app.post("/api/transcribe", async (req: Request, res: Response) => {
    try {
      const { audioBase64, mimeType = "audio/webm", language = "Hindi" } = req.body ?? {};
      if (typeof audioBase64 !== "string" || !audioBase64.trim()) {
        res.status(400).json({ error: "Audio data is required." });
        return;
      }

      const prompt =
        language === "Hindi"
          ? "Transcribe this spoken audio accurately. If spoken in Hindi, use Devanagari script; if spoken in English, use English. Return only the transcribed text."
          : "Transcribe this spoken audio accurately. Return only the transcribed text.";

      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: String(mimeType),
                data: audioBase64,
              },
            },
            { text: prompt },
          ],
        },
      });

      res.json({ text: (response.text ?? "").trim() });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LAIGARBOY07 STUDIO AI running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
