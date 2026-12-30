import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import {
  formatGeminiErrorResponse,
  generateWithGeminiFallback,
} from "@/lib/geminiResilience";

interface LyricAssistRequestBody {
  currentLine?: string;
  previousLines?: string[];
  bpm?: number | string | null;
  language?: "auto" | "he" | "en";
}

interface ParsedLyricAssist {
  detectedLanguage?: "he" | "en";
  rhymes?: { word?: string; syllables?: number }[];
  nextLines?: { text?: string; syllables?: number; flowNote?: string }[];
  tipHe?: string;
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

    const body = (await request.json()) as LyricAssistRequestBody;
    const currentLine = body.currentLine?.trim() || "";
    if (!currentLine) {
      return NextResponse.json(
        { error: "נא לבחור או להזין שורה לניתוח חרוזים והמשך." },
        { status: 400 },
      );
    }

    const previousLines = Array.isArray(body.previousLines)
      ? body.previousLines.map((l) => String(l).trim()).filter(Boolean).slice(-4)
      : [];
    const bpmNum = Number(body.bpm);
    const bpmLabel =
      Number.isFinite(bpmNum) && bpmNum >= 40 && bpmNum <= 220
        ? `${Math.round(bpmNum)} BPM`
        : "לא צוין (משקל 4/4 סטנדרטי)";

    const languagePref =
      body.language === "he"
        ? "עברית בלבד"
        : body.language === "en"
          ? "English only"
          : "זהה אוטומטית לפי שפת השורה הנוכחית והחזר באותה שפה";

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `אתה פזמונאי, כותב ראפ ומאמן פלואו (Flow) מקצועי בעברית ובאנגלית.
עזור ליוצר להמשיך ולדייק את השורה הנוכחית בהתאם לקצב ולמשקל השיר.

הקשר:
- שורות קודמות:
${previousLines.length > 0 ? previousLines.map((l, i) => `  ${i + 1}. ${l}`).join("\n") : "  (תחילת בית / אין שורות קודמות)"}
- השורה הנוכחית: "${currentLine}"
- קצב השיר (BPM): ${bpmLabel}
- שפת פלט מבוקשת לחרוזים והמשך: ${languagePref}

החזר JSON תקין בלבד במבנה הבא:
- detectedLanguage: "he" או "en"
- rhymes: 6 עד 8 הצעות לחרוזים חכמים ושימושיים (מילה/ביטוי קצר + מספר הברות syllables) למילה האחרונה בשורה הנוכחית.
- nextLines: 3 עד 4 השלמות לשורה הבאה שמתיישבות בטבעיות על ה-BPM והמשקל, כולל:
  - text: השורה המוצעת
  - syllables: מספר ההברות המדויק
  - flowNote: טיפ קצבי קצר בעברית (למשל "כניסה על ה-Downbeat" או "מתאים למשקל זריז")
- tipHe: טיפ קצר ומעשי אחד בעברית על קצב, הדגשה או חריזה עבור השורה.`;

    const { response, modelUsed } = await generateWithGeminiFallback({
      ai,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedLanguage: { type: Type.STRING },
            rhymes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  syllables: { type: Type.NUMBER },
                },
                required: ["word", "syllables"],
              },
            },
            nextLines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  syllables: { type: Type.NUMBER },
                  flowNote: { type: Type.STRING },
                },
                required: ["text", "syllables", "flowNote"],
              },
            },
            tipHe: { type: Type.STRING },
          },
          required: ["detectedLanguage", "rhymes", "nextLines", "tipHe"],
        },
      },
    });

    const rawText = (response.text || "")
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();
    const parsed = JSON.parse(rawText) as ParsedLyricAssist;

    return NextResponse.json({
      detectedLanguage: parsed.detectedLanguage === "en" ? "en" : "he",
      rhymes: Array.isArray(parsed.rhymes)
        ? parsed.rhymes
            .filter((r) => r?.word?.trim())
            .slice(0, 8)
            .map((r) => ({
              word: String(r.word).trim(),
              syllables: Math.max(1, Math.round(Number(r.syllables) || 1)),
            }))
        : [],
      nextLines: Array.isArray(parsed.nextLines)
        ? parsed.nextLines
            .filter((n) => n?.text?.trim())
            .slice(0, 4)
            .map((n) => ({
              text: String(n.text).trim(),
              syllables: Math.max(1, Math.round(Number(n.syllables) || 4)),
              flowNote: String(n.flowNote || "").trim(),
            }))
        : [],
      tipHe: parsed.tipHe?.trim() || "שמור על עקביות במספר ההברות בין שורות זוגיות לפלואו חלק.",
      modelUsed,
    });
  } catch (err: unknown) {
    console.error("Lyric assist error:", err);
    const { message, httpStatus } = formatGeminiErrorResponse(err);
    return NextResponse.json({ error: message }, { status: httpStatus });
  }
}
