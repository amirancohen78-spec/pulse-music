import { NextResponse } from "next/server";
import { GoogleGenAI, Type, createPartFromBase64 } from "@google/genai";
import type { MakeoverFrequencyBalance } from "@/lib/makeoverPresets";
import {
  formatGeminiErrorResponse,
  generateWithGeminiFallback,
} from "@/lib/geminiResilience";

const MAX_AUDIO_BYTES = 20 * 1024 * 1024; // 20 MB inline limit safety guard

function clamp(
  val: number,
  min: number,
  max: number,
  fallback: number,
): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function normalizeMimeType(rawType: string | null, fileName?: string): string {
  const clean = (rawType || "").split(";")[0].trim().toLowerCase();
  if (clean.startsWith("audio/")) return clean;
  const ext = (fileName || "").split(".").pop()?.toLowerCase();
  switch (ext) {
    case "wav":
      return "audio/wav";
    case "m4a":
      return "audio/mp4";
    case "aac":
      return "audio/aac";
    case "ogg":
      return "audio/ogg";
    case "flac":
      return "audio/flac";
    case "webm":
      return "audio/webm";
    case "mp3":
    default:
      return "audio/mpeg";
  }
}

interface ParsedAnalyzePayload {
  detectedKey?: string;
  detectedBpm?: number;
  targetLoudnessLufs?: string;
  frequencyBalance?: {
    low?: string;
    mid?: string;
    high?: string;
  };
  strengths?: string[];
  weaknesses?: string[];
  mixCritique?: string;
}

export async function POST(request: Request) {
  try {
    const apiKey =
      process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          code: "MISSING_API_KEY",
          error:
            "חסר מפתח GEMINI_API_KEY בהגדרות השרת (.env.local או משתני סביבה ב-Vercel).",
        },
        { status: 500 },
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let title = "ללא שם";
    let notes = "";
    let hasStems = false;
    let base64Audio: string | null = null;
    let mimeType = "audio/mpeg";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const audioFile = formData.get("audio") as File | null;
      title = String(
        formData.get("title") || audioFile?.name || "ללא שם",
      ).trim();
      notes = String(formData.get("notes") || "").trim();
      hasStems = String(formData.get("hasStems") || "false") === "true";

      if (audioFile && audioFile.size > 0) {
        if (audioFile.size > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            {
              error:
                "קובץ האודיו גדול מדי לניתוח ישיר (מעל 20MB). העלה MP3 או קטע מקוצר.",
            },
            { status: 413 },
          );
        }
        const arrayBuffer = await audioFile.arrayBuffer();
        base64Audio = Buffer.from(arrayBuffer).toString("base64");
        mimeType = normalizeMimeType(audioFile.type, audioFile.name);
      } else {
        const audioUrl = String(formData.get("audioUrl") || "").trim();
        if (audioUrl) {
          const audioRes = await fetch(audioUrl);
          if (!audioRes.ok) {
            return NextResponse.json(
              { error: "לא ניתן לקרוא את קובץ האודיו מהשרת." },
              { status: 400 },
            );
          }
          const arrayBuffer = await audioRes.arrayBuffer();
          if (arrayBuffer.byteLength > MAX_AUDIO_BYTES) {
            return NextResponse.json(
              {
                error:
                  "קובץ האודיו מהספרייה גדול מדי לניתוח ישיר (מעל 20MB).",
              },
              { status: 413 },
            );
          }
          base64Audio = Buffer.from(arrayBuffer).toString("base64");
          mimeType = normalizeMimeType(
            audioRes.headers.get("content-type"),
            audioUrl,
          );
        }
      }
    } else {
      const body = (await request.json()) as {
        title?: string;
        notes?: string;
        audioUrl?: string | null;
        audioBase64?: string | null;
        mimeType?: string | null;
        hasStems?: boolean;
      };
      title = body.title?.trim() || "ללא שם";
      notes = body.notes?.trim() || "";
      hasStems = Boolean(body.hasStems);

      if (body.audioBase64) {
        base64Audio = body.audioBase64;
        mimeType = normalizeMimeType(body.mimeType || null, title);
      } else if (body.audioUrl) {
        const audioRes = await fetch(body.audioUrl);
        if (!audioRes.ok) {
          return NextResponse.json(
            { error: "לא ניתן לקרוא את קובץ האודיו מהשרת." },
            { status: 400 },
          );
        }
        const arrayBuffer = await audioRes.arrayBuffer();
        if (arrayBuffer.byteLength > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            {
              error:
                "קובץ האודיו מהספרייה גדול מדי לניתוח ישיר (מעל 20MB).",
            },
            { status: 413 },
          );
        }
        base64Audio = Buffer.from(arrayBuffer).toString("base64");
        mimeType = normalizeMimeType(
          audioRes.headers.get("content-type"),
          body.audioUrl,
        );
      }
    }

    if (!base64Audio) {
      return NextResponse.json(
        { error: "לא סופק קובץ אודיו לניתוח." },
        { status: 400 },
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `אתה טכנאי מיקס, מאסטרינג ומפיק מוזיקלי בכיר.
האזן היטב לקובץ האודיו המצורף ונתח את המצב הנוכחי של השיר והמיקס (ללא הצעות סגנון יעד עדיין — רק אבחון טכני ואמנותי מדויק).

מטא-דאטה:
- שם הרצועה: "${title}"
- ערוצי Stems נפרדים זמינים: ${hasStems ? "כן" : "לא (מיקס סטריאו מלא)"}
- הערות היוצר: ${notes || "אין"}

החזר JSON תקין בלבד. כל הטקסטים בעברית ברורה ומקצועית (למעט detectedKey ו-targetLoudnessLufs):
- detectedKey: הסולם המוזיקלי המשוער (למשל "A minor", "C# major")
- detectedBpm: קצב BPM משוער (מספר שלם בין 45 ל-220)
- targetLoudnessLufs: יעד עוצמה מומלץ למאסטרינג ביחס לאופי הרצועה (למשל "-10.5 LUFS")
- frequencyBalance: אובייקט המתאר את איזון התדרים הנוכחי:
  - low: מצב התדרים הנמוכים/בס/סאב (משפט קצר)
  - mid: מצב תחום המיד/שירה/כלים מרכזיים (משפט קצר)
  - high: מצב הגבוהים/אוויר/מצילות/בהירות (משפט קצר)
- strengths: 2 עד 3 חוזקות בולטות במיקס או בהפקה הנוכחית
- weaknesses: 2 עד 3 חולשות או נקודות לשיפור במיקס הנוכחי
- mixCritique: סיכום ביקורת מיקס ממוקדת (2 משפטים).`;

    const { response, modelUsed } = await generateWithGeminiFallback({
      ai,
      contents: [createPartFromBase64(base64Audio, mimeType), prompt],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedKey: { type: Type.STRING },
            detectedBpm: { type: Type.NUMBER },
            targetLoudnessLufs: { type: Type.STRING },
            frequencyBalance: {
              type: Type.OBJECT,
              properties: {
                low: { type: Type.STRING },
                mid: { type: Type.STRING },
                high: { type: Type.STRING },
              },
              required: ["low", "mid", "high"],
            },
            strengths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            weaknesses: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            mixCritique: { type: Type.STRING },
          },
          required: [
            "detectedKey",
            "detectedBpm",
            "targetLoudnessLufs",
            "frequencyBalance",
            "strengths",
            "weaknesses",
            "mixCritique",
          ],
        },
      },
    });

    const rawText = (response.text || "")
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();
    const parsed = JSON.parse(rawText) as ParsedAnalyzePayload;

    const frequencyBalance: MakeoverFrequencyBalance = {
      low: parsed.frequencyBalance?.low?.trim() || "איזון נמוכים תקין.",
      mid: parsed.frequencyBalance?.mid?.trim() || "נוכחות מיד מאוזנת.",
      high: parsed.frequencyBalance?.high?.trim() || "תדרים גבוהים סבירים.",
    };

    return NextResponse.json({
      isMock: false,
      modelUsed,
      analysis: {
        detectedBpm: Math.round(clamp(Number(parsed.detectedBpm), 45, 220, 110)),
        detectedKey: parsed.detectedKey?.trim() || "Unknown",
        targetLoudnessLufs: parsed.targetLoudnessLufs?.trim() || "-10.5 LUFS",
        frequencyBalance,
        strengths:
          Array.isArray(parsed.strengths) && parsed.strengths.length > 0
            ? parsed.strengths.slice(0, 4)
            : ["אופי מוזיקלי ברור וזרימה נעימה."],
        weaknesses:
          Array.isArray(parsed.weaknesses) && parsed.weaknesses.length > 0
            ? parsed.weaknesses.slice(0, 4)
            : ["ניתן לחדד הפרדת תדרים ועומק במיקס."],
        mixCritique:
          parsed.mixCritique?.trim() ||
          "זוהתה בסיסיות טובה במיקס עם פוטנציאל גבוה לליטוש EQ ודינמיקה.",
      },
      message: "שלב 1/2 הושלם — זוהו סולם, BPM ואיזון התדרים.",
    });
  } catch (err: unknown) {
    console.error("Makeover analyze error:", err);
    const { message, httpStatus } = formatGeminiErrorResponse(err);
    return NextResponse.json({ error: message }, { status: httpStatus });
  }
}
