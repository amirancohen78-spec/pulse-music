import { NextResponse } from "next/server";
import { GoogleGenAI, Type, createPartFromBase64 } from "@google/genai";
import {
  formatGeminiErrorResponse,
  generateWithGeminiFallback,
} from "@/lib/geminiResilience";
import type { MakeoverDspProfile } from "@/lib/makeoverPresets";

const MAX_AUDIO_BYTES = 18 * 1024 * 1024;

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
    let genreTarget = "Modern Pop Radio (-9 LUFS)";
    let userBase64: string | null = null;
    let userMime = "audio/mpeg";
    let refBase64: string | null = null;
    let refMime = "audio/mpeg";
    let refName = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      title = String(formData.get("title") || "ללא שם").trim();
      genreTarget = String(
        formData.get("genreTarget") || "Modern Pop Radio (-9 LUFS)",
      ).trim();

      const userAudio = formData.get("userAudio") as File | null;
      const userAudioUrl = String(formData.get("userAudioUrl") || "").trim();
      const referenceAudio = formData.get("referenceAudio") as File | null;

      if (userAudio && userAudio.size > 0) {
        if (userAudio.size > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            { error: "קובץ השיר גדול מדי להשוואה ישירה (מעל 18MB)." },
            { status: 413 },
          );
        }
        userBase64 = Buffer.from(await userAudio.arrayBuffer()).toString(
          "base64",
        );
        userMime = normalizeMimeType(userAudio.type, userAudio.name);
      } else if (userAudioUrl) {
        const res = await fetch(userAudioUrl);
        if (!res.ok) {
          return NextResponse.json(
            { error: "לא ניתן לקרוא את קובץ השיר מהשרת." },
            { status: 400 },
          );
        }
        const buf = await res.arrayBuffer();
        if (buf.byteLength > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            { error: "קובץ השיר מהספרייה גדול מדי להשוואה (מעל 18MB)." },
            { status: 413 },
          );
        }
        userBase64 = Buffer.from(buf).toString("base64");
        userMime = normalizeMimeType(
          res.headers.get("content-type"),
          userAudioUrl,
        );
      }

      if (referenceAudio && referenceAudio.size > 0) {
        if (referenceAudio.size > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            { error: "קובץ הרפרנס גדול מדי (מעל 18MB). העלה קטע קצר יותר." },
            { status: 413 },
          );
        }
        refName = referenceAudio.name;
        refBase64 = Buffer.from(await referenceAudio.arrayBuffer()).toString(
          "base64",
        );
        refMime = normalizeMimeType(referenceAudio.type, referenceAudio.name);
      }
    } else {
      const body = (await request.json()) as {
        title?: string;
        genreTarget?: string;
        userAudioUrl?: string;
      };
      title = body.title?.trim() || "ללא שם";
      genreTarget = body.genreTarget?.trim() || "Modern Pop Radio (-9 LUFS)";
      if (body.userAudioUrl) {
        const res = await fetch(body.userAudioUrl);
        if (res.ok) {
          const buf = await res.arrayBuffer();
          if (buf.byteLength <= MAX_AUDIO_BYTES) {
            userBase64 = Buffer.from(buf).toString("base64");
            userMime = normalizeMimeType(
              res.headers.get("content-type"),
              body.userAudioUrl,
            );
          }
        }
      }
    }

    if (!userBase64) {
      return NextResponse.json(
        { error: "לא סופק קובץ אודיו להשוואת מאסטרינג." },
        { status: 400 },
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contents: any[] = [
      createPartFromBase64(userBase64, userMime),
    ];
    if (refBase64) {
      contents.push(createPartFromBase64(refBase64, refMime));
    }

    const comparisonMode = refBase64
      ? `האודיו הראשון הוא השיר של היוצר ("${title}"). האודיו השני הוא טראק הרפרנס המסחרי ("${refName || "Reference"}"). השווה ביניהם ישירות.`
      : `האודיו המצורף הוא השיר של היוצר ("${title}"). אין קובץ רפרנס שני — השווה מול הסטנדרט המסחרי של הז'אנר: "${genreTarget}".`;

    const prompt = `אתה טכנאי מאסטרינג בינלאומי.
${comparisonMode}

תפקידך להשוות איזון טונאלי (Tonal Balance), פאנץ' דינמי (Punch) ועוצמה מורגשת (LUFS), ולהחזיר פרמטרי Web Audio API שיקריבו את השיר של היוצר ליעד בצורה שמיעה ומאוזנת בערוץ B.

החזר JSON תקין בלבד. כל התיאורים בעברית מקצועית (למעט userLufs, targetLufs ו-band באנגלית):
- userLufs: הערכת LUFS של השיר המקורי (למשל "-13.4 LUFS")
- targetLufs: ה-LUFS של הרפרנס / יעד הז'אנר (למשל "-9.0 LUFS")
- tonalShiftHe: הסבר קצר בעברית על ההבדל הטונאלי הכללי שנסגר
- punchDeltaHe: הסבר קצר על הפאנץ' והקומפרסיה שהותאמה
- loudnessDeltaHe: הסבר קצר על הפער בעוצמה המורגשת והאיזון
- summaryHe: סיכום מאסטרינג ברור (2 משפטים)
- bands: בדיוק 3 אובייקטים עבור "LOW", "MID", "HIGH" עם:
  - band: "LOW" | "MID" | "HIGH"
  - beforeNote: מה היה חסר/עודף במקור
  - afterNote: מה מתקן ה-Matched DSP
  - deltaDb: השינוי ב-dB (-9 עד +9)
- dspProfile:
  - lowGainDb: -9 עד +9 dB
  - lowFreqHz: 60 עד 220 Hz
  - midGainDb: -8 עד +8 dB
  - midFreqHz: 400 עד 4500 Hz
  - midQ: 0.5 עד 3.5
  - highGainDb: -9 עד +9 dB
  - highFreqHz: 5000 עד 12000 Hz
  - lowpassFreqHz: 3200 עד 20000 Hz
  - lowpassQ: 0.5 עד 2.8
  - compThresholdDb: -30 עד -6 dB
  - compRatio: 1.2 עד 6.0
  - makeupGain: 0.85 עד 1.25`;

    contents.push(prompt);

    const { response, modelUsed } = await generateWithGeminiFallback({
      ai,
      contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            userLufs: { type: Type.STRING },
            targetLufs: { type: Type.STRING },
            tonalShiftHe: { type: Type.STRING },
            punchDeltaHe: { type: Type.STRING },
            loudnessDeltaHe: { type: Type.STRING },
            summaryHe: { type: Type.STRING },
            bands: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  band: { type: Type.STRING },
                  beforeNote: { type: Type.STRING },
                  afterNote: { type: Type.STRING },
                  deltaDb: { type: Type.NUMBER },
                },
                required: ["band", "beforeNote", "afterNote", "deltaDb"],
              },
            },
            dspProfile: {
              type: Type.OBJECT,
              properties: {
                lowGainDb: { type: Type.NUMBER },
                lowFreqHz: { type: Type.NUMBER },
                midGainDb: { type: Type.NUMBER },
                midFreqHz: { type: Type.NUMBER },
                midQ: { type: Type.NUMBER },
                highGainDb: { type: Type.NUMBER },
                highFreqHz: { type: Type.NUMBER },
                lowpassFreqHz: { type: Type.NUMBER },
                lowpassQ: { type: Type.NUMBER },
                compThresholdDb: { type: Type.NUMBER },
                compRatio: { type: Type.NUMBER },
                makeupGain: { type: Type.NUMBER },
              },
              required: [
                "lowGainDb",
                "lowFreqHz",
                "midGainDb",
                "midFreqHz",
                "midQ",
                "highGainDb",
                "highFreqHz",
                "lowpassFreqHz",
                "lowpassQ",
                "compThresholdDb",
                "compRatio",
                "makeupGain",
              ],
            },
          },
          required: [
            "userLufs",
            "targetLufs",
            "tonalShiftHe",
            "punchDeltaHe",
            "loudnessDeltaHe",
            "summaryHe",
            "bands",
            "dspProfile",
          ],
        },
      },
    });

    const rawText = (response.text || "")
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();
    const parsed = JSON.parse(rawText) as {
      userLufs?: string;
      targetLufs?: string;
      tonalShiftHe?: string;
      punchDeltaHe?: string;
      loudnessDeltaHe?: string;
      summaryHe?: string;
      bands?: {
        band?: string;
        beforeNote?: string;
        afterNote?: string;
        deltaDb?: number;
      }[];
      dspProfile?: Partial<MakeoverDspProfile>;
    };

    const rawDsp = parsed.dspProfile || {};
    const dspProfile: MakeoverDspProfile = {
      lowGainDb: clamp(Number(rawDsp.lowGainDb), -9, 9, 2.5),
      lowFreqHz: Math.round(clamp(Number(rawDsp.lowFreqHz), 60, 220, 100)),
      midGainDb: clamp(Number(rawDsp.midGainDb), -8, 8, 1.0),
      midFreqHz: Math.round(clamp(Number(rawDsp.midFreqHz), 400, 4500, 2200)),
      midQ: clamp(Number(rawDsp.midQ), 0.5, 3.5, 1.1),
      highGainDb: clamp(Number(rawDsp.highGainDb), -9, 9, 3.0),
      highFreqHz: Math.round(clamp(Number(rawDsp.highFreqHz), 5000, 12000, 9000)),
      lowpassFreqHz: Math.round(
        clamp(Number(rawDsp.lowpassFreqHz), 3200, 20000, 19500),
      ),
      lowpassQ: clamp(Number(rawDsp.lowpassQ), 0.5, 2.8, 0.7),
      compThresholdDb: clamp(Number(rawDsp.compThresholdDb), -30, -6, -18),
      compRatio: clamp(Number(rawDsp.compRatio), 1.2, 6.0, 3.2),
      makeupGain: clamp(Number(rawDsp.makeupGain), 0.85, 1.25, 1.12),
    };

    const defaultBands = [
      {
        band: "LOW",
        beforeNote: "תחום בס מעט רך ביחס לרפרנס",
        afterNote: "חיזוק תחתית מבוקרת",
        deltaDb: dspProfile.lowGainDb,
      },
      {
        band: "MID",
        beforeNote: "נוכחות מיד טבעית",
        afterNote: "ליטוש בהירות שירה",
        deltaDb: dspProfile.midGainDb,
      },
      {
        band: "HIGH",
        beforeNote: "מעט חוסר אוויר בגבוהים",
        afterNote: "פתיחת הברקה עדינה",
        deltaDb: dspProfile.highGainDb,
      },
    ];

    const bands =
      Array.isArray(parsed.bands) && parsed.bands.length >= 3
        ? parsed.bands.slice(0, 3).map((b, i) => ({
            band: (b.band || defaultBands[i].band).toUpperCase(),
            beforeNote: b.beforeNote?.trim() || defaultBands[i].beforeNote,
            afterNote: b.afterNote?.trim() || defaultBands[i].afterNote,
            deltaDb: clamp(Number(b.deltaDb), -9, 9, defaultBands[i].deltaDb),
          }))
        : defaultBands;

    return NextResponse.json({
      modelUsed,
      referenceLabel: refBase64 ? refName || "טראק רפרנס" : genreTarget,
      comparison: {
        userLufs: parsed.userLufs?.trim() || "-13.0 LUFS",
        targetLufs: parsed.targetLufs?.trim() || "-9.0 LUFS",
        tonalShiftHe: parsed.tonalShiftHe?.trim() || "איזון טונאלי מותאם לרפרנס.",
        punchDeltaHe: parsed.punchDeltaHe?.trim() || "קומפרסיה מאוזנת לחידוד הדינמיקה.",
        loudnessDeltaHe:
          parsed.loudnessDeltaHe?.trim() || "פיצוי עוצמה מותאם להשוואה הוגנת.",
        summaryHe: parsed.summaryHe?.trim() || "פרופיל התאמת רפרנס הוחל על ערוץ B.",
        bands,
      },
      dspProfile,
      message: "התאמת הרפרנס הושלמה והוחלה חיה על ערוץ B!",
    });
  } catch (err: unknown) {
    console.error("Reference match error:", err);
    const { message, httpStatus } = formatGeminiErrorResponse(err);
    return NextResponse.json({ error: message }, { status: httpStatus });
  }
}
