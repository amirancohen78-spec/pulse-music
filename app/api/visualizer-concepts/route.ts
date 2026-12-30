import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import {
  formatGeminiErrorResponse,
  generateWithGeminiFallback,
} from "@/lib/geminiResilience";

export interface VisualizerConcept {
  id: string;
  name: string;
  moodHe: string;
  descriptionHe: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  barStyle: "bars" | "mirrored" | "circular" | "wave";
  typographyTone: "bold" | "minimal" | "neon";
  glowIntensity: number;
}

interface RequestBody {
  title?: string;
  artist?: string;
  bpm?: number | string | null;
  musicalKey?: string | null;
  moodHint?: string | null;
}

const VALID_BAR_STYLES = new Set(["bars", "mirrored", "circular", "wave"]);
const VALID_TYPOGRAPHY = new Set(["bold", "minimal", "neon"]);

function sanitizeHex(raw: unknown, fallback: string): string {
  const s = typeof raw === "string" ? raw.trim() : "";
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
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

    const body = (await request.json()) as RequestBody;
    const title = body.title?.trim() || "סינגל חדש";
    const artist = body.artist?.trim() || "Pulse Artist";
    const bpm = body.bpm ? String(body.bpm).trim() : "לא צוין";
    const musicalKey = body.musicalKey?.trim() || "לא צוין";
    const moodHint = body.moodHint?.trim() || "לא צוין";

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `אתה ארט-דיירקטור, מעצב עטיפות סינגלים ובמאי ויזואליזציה למוזיקה ברמה בינלאומית.
עצב בדיוק 3 קונספטים ויזואליים שונים ומרהיבים (פלטת צבעים + סגנון גלי קול + אופי טיפוגרפי) עבור עטיפת סינגל וסרטון רילס / טיקטוק אנכי:

פרטי הרצועה:
- שם השיר: "${title}"
- שם האמן: "${artist}"
- קצב (BPM): ${bpm}
- סולם מוזיקלי: ${musicalKey}
- אווירה / כיוון מבוקש: ${moodHint}

החזר JSON תקין בלבד. כל צבע חייב להיות בפורמט HEX בן 6 ספרות (למשל "#10b981").
עבור כל קונספט החזר:
- name: שם קצר ומעורר השראה בעברית (2–3 מילים)
- moodHe: תגית אווירה קצרה בעברית (למשל "לילה אלקטרוני", "חום אקוסטי")
- descriptionHe: הסבר קצר בעברית (משפט אחד) למה הפלטה והסגנון מתאימים ל-BPM ולסולם של השיר
- backgroundColor: צבע רקע כהה ויוקרתי (HEX)
- primaryColor: צבע ראשי עז לגלי הקול (HEX)
- secondaryColor: צבע משני להשלמת הגרדיאנט (HEX)
- accentColor: צבע הדגשה לטקסטים/זוהר (HEX)
- barStyle: אחד מתוך "bars" | "mirrored" | "circular" | "wave"
- typographyTone: אחד מתוך "bold" | "minimal" | "neon"
- glowIntensity: מספר בין 0.2 ל-1.0

הקפד שלכל אחד מ-3 הקונספטים תהיה פלטה שונה ו-barStyle שונה כדי שליוצר יהיה מגוון אמיתי לבחירה.`;

    const { response, modelUsed } = await generateWithGeminiFallback({
      ai,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            concepts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  moodHe: { type: Type.STRING },
                  descriptionHe: { type: Type.STRING },
                  backgroundColor: { type: Type.STRING },
                  primaryColor: { type: Type.STRING },
                  secondaryColor: { type: Type.STRING },
                  accentColor: { type: Type.STRING },
                  barStyle: { type: Type.STRING },
                  typographyTone: { type: Type.STRING },
                  glowIntensity: { type: Type.NUMBER },
                },
                required: [
                  "name",
                  "moodHe",
                  "descriptionHe",
                  "backgroundColor",
                  "primaryColor",
                  "secondaryColor",
                  "accentColor",
                  "barStyle",
                  "typographyTone",
                  "glowIntensity",
                ],
              },
            },
          },
          required: ["concepts"],
        },
      },
    });

    const rawText = (response.text || "")
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();
    const parsed = JSON.parse(rawText) as {
      concepts?: Partial<VisualizerConcept>[];
    };

    const fallbacks: VisualizerConcept[] = [
      {
        id: "c1",
        name: "אמרלד סטודיו",
        moodHe: "מודרני ונקי",
        descriptionHe: "ניגודיות נקייה של ירוק אמרלד וגרפיט המדגישה את הקצב.",
        backgroundColor: "#09090b",
        primaryColor: "#10b981",
        secondaryColor: "#34d399",
        accentColor: "#6ee7b7",
        barStyle: "mirrored",
        typographyTone: "bold",
        glowIntensity: 0.7,
      },
      {
        id: "c2",
        name: "ניאון חצות",
        moodHe: "אלקטרוני וסוחף",
        descriptionHe: "סגול ניאון וורוד עמוק לאנרגיה גבוהה ברשתות החברתיות.",
        backgroundColor: "#0b0618",
        primaryColor: "#a855f7",
        secondaryColor: "#ec4899",
        accentColor: "#e9d5ff",
        barStyle: "circular",
        typographyTone: "neon",
        glowIntensity: 0.9,
      },
      {
        id: "c3",
        name: "שקיעה אקוסטית",
        moodHe: "חם ואינטימי",
        descriptionHe: "גווני ענבר וזהב רך המעניקים תחושה אורגנית ומזמינה.",
        backgroundColor: "#120c08",
        primaryColor: "#f59e0b",
        secondaryColor: "#f97316",
        accentColor: "#fde68a",
        barStyle: "wave",
        typographyTone: "minimal",
        glowIntensity: 0.55,
      },
    ];

    const list = Array.isArray(parsed.concepts) ? parsed.concepts : [];
    const concepts: VisualizerConcept[] = fallbacks.map((fb, idx) => {
      const item = list[idx];
      if (!item) return fb;
      const barStyle =
        item.barStyle && VALID_BAR_STYLES.has(item.barStyle)
          ? (item.barStyle as VisualizerConcept["barStyle"])
          : fb.barStyle;
      const typographyTone =
        item.typographyTone && VALID_TYPOGRAPHY.has(item.typographyTone)
          ? (item.typographyTone as VisualizerConcept["typographyTone"])
          : fb.typographyTone;
      const glowRaw = Number(item.glowIntensity);
      const glowIntensity = Number.isFinite(glowRaw)
        ? Math.max(0.2, Math.min(1, glowRaw))
        : fb.glowIntensity;

      return {
        id: `concept_${idx + 1}`,
        name: item.name?.trim() || fb.name,
        moodHe: item.moodHe?.trim() || fb.moodHe,
        descriptionHe: item.descriptionHe?.trim() || fb.descriptionHe,
        backgroundColor: sanitizeHex(item.backgroundColor, fb.backgroundColor),
        primaryColor: sanitizeHex(item.primaryColor, fb.primaryColor),
        secondaryColor: sanitizeHex(item.secondaryColor, fb.secondaryColor),
        accentColor: sanitizeHex(item.accentColor, fb.accentColor),
        barStyle,
        typographyTone,
        glowIntensity,
      };
    });

    return NextResponse.json({
      concepts,
      modelUsed,
    });
  } catch (err: unknown) {
    console.error("Visualizer concepts error:", err);
    const { message, httpStatus } = formatGeminiErrorResponse(err);
    return NextResponse.json({ error: message }, { status: httpStatus });
  }
}
