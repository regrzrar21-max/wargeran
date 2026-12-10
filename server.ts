import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express from "express";
import type { Request, Response } from "express";
import multer from "multer";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB
const INLINE_THRESHOLD_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_DIALECTS = new Set([
  "کوردیی ناوەندی (سۆرانی)",
  "کوردیی باکووری (بادینی)",
]);

interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY_MISSING");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sanitizeDialect(input: unknown): string {
  if (typeof input === "string" && ALLOWED_DIALECTS.has(input)) {
    return input;
  }
  return "کوردیی ناوەندی (سۆرانی)";
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/
  );
  return match ? match[1] : null;
}

function normalizeCues(raw: unknown): SubtitleCue[] {
  if (!Array.isArray(raw)) return [];
  const result: SubtitleCue[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const start = Number(rec.start);
    const end = Number(rec.end);
    const text = typeof rec.text === "string" ? rec.text.trim() : "";
    if (!Number.isFinite(start) || !Number.isFinite(end) || !text) continue;
    const safeStart = Math.max(0, start);
    const safeEnd = Math.max(safeStart + 0.5, end);
    result.push({
      start: Number(safeStart.toFixed(2)),
      end: Number(safeEnd.toFixed(2)),
      text,
    });
  }
  return result.sort((a, b) => a.start - b.start);
}

function parseJsonCuesFromText(rawText: string): SubtitleCue[] {
  const trimmed = rawText.trim();
  const fenced = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
  try {
    return normalizeCues(JSON.parse(fenced));
  } catch {
    const startIdx = fenced.indexOf("[");
    const endIdx = fenced.lastIndexOf("]");
    if (startIdx !== -1 && endIdx > startIdx) {
      try {
        return normalizeCues(JSON.parse(fenced.slice(startIdx, endIdx + 1)));
      } catch {
        return [];
      }
    }
    return [];
  }
}

function formatApiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("GEMINI_API_KEY_MISSING")) {
    return {
      status: 500,
      message:
        "کلیلی Gemini API لە ڕێکخستنی سێرڤەردا (Settings > Secrets) دانەنراوە.",
    };
  }
  if (msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID") || msg.includes("403")) {
    return {
      status: 403,
      message:
        "کلیلی Gemini API نادروستە یان دەسەڵاتی نییە. تکایە لە Settings > Secrets پشکنینی بۆ بکە.",
    };
  }
  if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429")) {
    return {
      status: 429,
      message:
        "سنووری بەکارهێنانی Gemini API پڕ بووە. تکایە کەمێکی تر هەوڵ بدەرەوە.",
    };
  }
  return {
    status: 500,
    message: "کێشەیەک لە کاتی وەرگێڕان ڕوویدا. تکایە دووبارە هەوڵ بدەرەوە.",
  };
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("video/") || file.mimetype.startsWith("audio/")) {
      cb(null, true);
    } else {
      cb(new Error("INVALID_MEDIA_TYPE"));
    }
  },
});

const subtitleResponseSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      start: {
        type: Type.NUMBER,
        description: "Start time of the subtitle cue in seconds.",
      },
      end: {
        type: Type.NUMBER,
        description: "End time of the subtitle cue in seconds.",
      },
      text: {
        type: Type.STRING,
        description: "Natural, accurate Kurdish subtitle text for this segment.",
      },
    },
    required: ["start", "end", "text"],
  },
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post(
    "/api/translate-video",
    (req: Request, res: Response, next) => {
      upload.single("video")(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) {
          if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({
              error: "قەبارەی فایلەکە لە ١٠٠ مێگابایت زیاترە.",
            });
          }
          return res.status(400).json({ error: "هەڵە لە بارکردنی فایلەکە." });
        }
        if (err instanceof Error && err.message === "INVALID_MEDIA_TYPE") {
          return res.status(400).json({
            error: "تکایە تەنها فایلی ڤیدیۆ یان دەنگ هەڵبژێرە.",
          });
        }
        if (err) {
          return res.status(400).json({ error: "فایلەکە وەرنەگیرا." });
        }
        next();
      });
    },
    async (req: Request, res: Response) => {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: "هیچ فایلێکی ڤیدیۆ بارنەکراوە." });
      }

      const dialect = sanitizeDialect(req.body?.dialect);
      const mimeType = file.mimetype || "video/mp4";
      let tmpFilePath: string | null = null;
      let uploadedFileName: string | null = null;
      let ai: GoogleGenAI | null = null;

      try {
        ai = getAiClient();
        const prompt = `Listen carefully to all spoken audio in this media file and transcribe + translate it into natural, fluent ${dialect}.
Use authentic Kurdish Arabic-script orthography (ئ، پ، چ، ژ، ڤ، گ، ڵ، ڕ، ۆ، ێ، هـ).
Segment the dialogue into concise, readable subtitle lines (1-2 lines max per cue) with accurate start and end timestamps in seconds.`;

        let mediaPart:
          | { inlineData: { mimeType: string; data: string } }
          | { fileData: { fileUri: string; mimeType: string } };

        if (file.size <= INLINE_THRESHOLD_BYTES) {
          mediaPart = {
            inlineData: {
              mimeType,
              data: file.buffer.toString("base64"),
            },
          };
        } else {
          const tmpBase = path.resolve(os.tmpdir());
          const safeName = `kurdish-studio-${crypto.randomUUID()}.bin`;
          const candidate = path.resolve(tmpBase, safeName);
          if (!candidate.startsWith(tmpBase + path.sep)) {
            throw new Error("INVALID_TEMP_PATH");
          }
          tmpFilePath = candidate;
          await fs.promises.writeFile(tmpFilePath, file.buffer);

          const uploaded = await ai.files.upload({
            file: tmpFilePath,
            config: { mimeType },
          });
          uploadedFileName = uploaded.name ?? null;

          let activeFile = uploaded;
          let attempts = 0;
          while (activeFile.state === "PROCESSING" && attempts < 30) {
            await new Promise((r) => setTimeout(r, 2000));
            if (!uploaded.name) break;
            activeFile = await ai.files.get({ name: uploaded.name });
            attempts += 1;
          }

          if (activeFile.state === "FAILED" || !activeFile.uri) {
            return res.status(502).json({
              error: "پرۆسێسکردنی ڤیدیۆکە لە لایەن سێرڤەرەوە سەرکەوتوو نەبوو.",
            });
          }

          mediaPart = {
            fileData: {
              fileUri: activeFile.uri,
              mimeType: activeFile.mimeType || mimeType,
            },
          };
        }

        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: {
            parts: [mediaPart, { text: prompt }],
          },
          config: {
            responseMimeType: "application/json",
            responseSchema: subtitleResponseSchema,
          },
        });

        const cues = parseJsonCuesFromText(response.text ?? "[]");
        if (!cues.length) {
          return res.status(422).json({
            error: "هیچ قسەیەک یان دەقێک لەم ڤیدیۆیەدا نەدۆزرایەوە بۆ وەرگێڕان.",
          });
        }

        return res.json({ cues, dialect });
      } catch (err) {
        const formatted = formatApiError(err);
        return res.status(formatted.status).json({ error: formatted.message });
      } finally {
        if (tmpFilePath) {
          await fs.promises.unlink(tmpFilePath).catch(() => {});
        }
        if (ai && uploadedFileName) {
          await ai.files.delete({ name: uploadedFileName }).catch(() => {});
        }
      }
    }
  );

  app.post("/api/translate-youtube", async (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.url === "string" ? req.body.url.trim() : "";
    const videoId = extractYouTubeId(rawUrl);
    if (!videoId) {
      return res.status(400).json({
        error: "تکایە لینکێکی دروستی یوتیوب دابنێ (وەک youtube.com/watch?v=...).",
      });
    }

    const dialect = sanitizeDialect(req.body?.dialect);
    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;

    try {
      const ai = getAiClient();
      const prompt = `Look up and analyze the YouTube video at ${canonicalUrl}.
Create time-synced Kurdish subtitles translated into natural, fluent ${dialect} using authentic Kurdish script (ئ، پ، چ، ژ، ڤ، گ، ڵ، ڕ، ۆ، ێ، هـ).
Return ONLY a valid JSON array with no extra prose or markdown, in the exact format:
[{"start":0,"end":4,"text":"..."}]`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          tools: [{ urlContext: {} }, { googleSearch: {} }],
        },
      });

      const cues = parseJsonCuesFromText(response.text ?? "[]");
      if (!cues.length) {
        return res.status(422).json({
          error:
            "نەتوانرا زانیاری دەنگی ئەم ڤیدیۆیەی یوتیوب بخوێندرێتەوە. دەتوانیت فایلەکە دابگریت و بەشی بارکردنی ڤیدیۆ بەکاربهێنیت.",
        });
      }

      return res.json({ cues, dialect, videoId });
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/retranslate-cues", async (req: Request, res: Response) => {
    const rawCues = normalizeCues(req.body?.cues);
    if (!rawCues.length || rawCues.length > 300) {
      return res.status(400).json({
        error: "لیستی ژێرنووسەکان بەتاڵە یان زۆر درێژە.",
      });
    }
    const dialect = sanitizeDialect(req.body?.dialect);
    const mode = req.body?.mode === "polish" ? "polish" : "dialect";

    try {
      const ai = getAiClient();
      const instruction =
        mode === "polish"
          ? `Polish and improve the Kurdish grammar, spelling, and natural phrasing of these subtitle cues in ${dialect}. Keep the exact same start and end timestamps for every cue.`
          : `Adapt and translate these Kurdish subtitle cues into natural ${dialect} with authentic Kurdish spelling. Keep the exact same start and end timestamps for every cue.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `${instruction}\n\nInput cues JSON:\n${JSON.stringify(rawCues)}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: subtitleResponseSchema,
        },
      });

      const cues = parseJsonCuesFromText(response.text ?? "[]");
      if (!cues.length) {
        return res.status(422).json({
          error: "نەتوانرا ژێرنووسەکان نوێ بکرێنەوە.",
        });
      }

      return res.json({ cues, dialect });
    } catch (err) {
      const formatted = formatApiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
