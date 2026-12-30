import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import {
  getMakeoverPreset,
  scaleDspProfile,
  type MakeoverDspProfile,
  type MakeoverFrequencyBalance,
  type MakeoverMelodyIdea,
  type MakeoverPresetId,
} from "@/lib/makeoverPresets";
import {
  formatGeminiErrorResponse,
  generateWithGeminiFallback,
} from "@/lib/geminiResilience";

const VALID_PRESETS = new Set<MakeoverPresetId>([
  "modern_pop",
  "lofi_chill",
  "acoustic_strip",
  "club_electronic",
]);

function clamp(
  val: number,
  min: number,
  max: number,
  fallback: number,
): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

interface ProcessRequestBody {
  title?: string;
  presetId?: MakeoverPresetId;
  mixBalance?: number;
  melodyVariation?: number;
  notes?: string;
  hasStems?: boolean;
  analysis?: {
    detectedKey?: string;
    detectedBpm?: number;
    targetLoudnessLufs?: string;
    frequencyBalance?: MakeoverFrequencyBalance;
    strengths?: string[];
    weaknesses?: string[];
    mixCritique?: string;
  };
}

interface ParsedProcessPayload {
  summary?: string;
  targetLoudnessLufs?: string;
  mixSuggestions?: string[];
  dspProfile?: {
    lowGainDb?: number;
    lowFreqHz?: number;
    midGainDb?: number;
    midFreqHz?: number;
    midQ?: number;
    highGainDb?: number;
    highFreqHz?: number;
    lowpassFreqHz?: number;
    lowpassQ?: number;
    compThresholdDb?: number;
    compRatio?: number;
    makeupGain?: number;
  };
  melodyIdeas?: MakeoverMelodyIdea[];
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

    const body = (await request.json()) as ProcessRequestBody;
    const presetId: MakeoverPresetId =
      body.presetId && VALID_PRESETS.has(body.presetId)
        ? body.presetId
        : "modern_pop";
    const preset = getMakeoverPreset(presetId);
    const mixBalance = clamp(
      Number(body.mixBalance ?? preset.defaultMixBalance),
      0,
      100,
      preset.defaultMixBalance,
    );
    const melodyVariation = clamp(
      Number(body.melodyVariation ?? preset.defaultMelodyVariation),
      0,
      100,
      preset.defaultMelodyVariation,
    );
    const title = body.title?.trim() || "ללא שם";
    const notes = body.notes?.trim() || "";
    const hasStems = Boolean(body.hasStems);
    const analysis = body.analysis || {};
    const detectedKey = analysis.detectedKey || "A minor";
    const detectedBpm = analysis.detectedBpm || 110;
    const fallbackDsp = scaleDspProfile(preset.dsp, mixBalance);

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `אתה מפיק מוזיקלי, טכנאי מאסטרינג ומעבד בכיר.
קיבלת את תוצאות הניתוח של השיר "${title}" וכן את סגנון היעד שביקש היוצר.
תפקידך כעת לתכנן **טרנספורמציה אמיתית ומורגשת** עבור ערוץ ההשוואה B (Track B) במנוע ה-Web Audio API החי, וליצור 3 רעיונות מלודיים/עיבודיים פרקטיים.

נתוני ניתוח השיר (משלב 1):
- סולם מזוהה: ${detectedKey}
- קצב משוער: ${detectedBpm} BPM
- איזון תדרים נוכחי:
  * Low: ${analysis.frequencyBalance?.low || "לא צוין"}
  * Mid: ${analysis.frequencyBalance?.mid || "לא צוין"}
  * High: ${analysis.frequencyBalance?.high || "לא צוין"}
- חוזקות: ${(analysis.strengths || []).join(" | ") || "לא צוין"}
- חולשות: ${(analysis.weaknesses || []).join(" | ") || "לא צוין"}
- ביקורת מיקס: ${analysis.mixCritique || "לא צוין"}

הגדרות יעד מהיוצר:
- סגנון Makeover (Preset): "${preset.name}" (${preset.labelHe}) — ${preset.taglineHe}
- עוצמת Mix Balance: ${mixBalance}% (0=שינוי עדין, 100=עיבוד אגרסיבי ומודגש)
- עוצמת Melody Variation: ${melodyVariation}% (0=נאמן למקור, 100=רעיונות יצירתיים מחודשים)
- Stems נפרדים זמינים: ${hasStems ? "כן" : "לא"}
- הערות היוצר: ${notes || "אין"}

הנחיות קריטיות לפרמטרי Web Audio API (dspProfile):
בחר ערכים שייצרו הבדל **שמיע ומוזיקלי אמיתי** ב-A/B בהתאם לחולשות השיר, לסגנון ${preset.name} ולעוצמה ${mixBalance}%:
- lowGainDb: -9 עד +9 dB
- lowFreqHz: 60 עד 220 Hz
- midGainDb: -8 עד +8 dB
- midFreqHz: 400 עד 4500 Hz
- midQ: 0.5 עד 3.5
- highGainDb: -9 עד +9 dB
- highFreqHz: 5000 עד 12000 Hz
- lowpassFreqHz: 2600 עד 20000 Hz (למשל Lo-Fi חם סביב 3200–5500Hz; פופ/קלאב/אקוסטי פתוח 14000–20000Hz)
- lowpassQ: 0.5 עד 2.8
- compThresholdDb: -30 עד -6 dB
- compRatio: 1.2 עד 6.0
- makeupGain: 0.85 עד 1.25 (מכפיל ווליום לאיזון לאחר עיבוד)

החזר JSON תקין בלבד. כל הטקסטים בעברית מקצועית (למעט targetLoudnessLufs, category ו-musicalCue באנגלית/סימון מוזיקלי קצר):
- summary: סיכום ברור (2-3 משפטים) של השינוי שיוחל על ערוץ B ומדוע הוא משפר את המיקס הנוכחי.
- targetLoudnessLufs: יעד LUFS לסגנון המטרה (למשל "${preset.targetLufs}").
- mixSuggestions: 3 המלצות מעשיות לביצוע במיקס/DAW.
- dspProfile: האובייקט עם כל 12 הפרמטרים למעלה.
- melodyIdeas: בדיוק 3 רעיונות יצירתיים ומעשיים למלודיה ועיבוד בסולם ${detectedKey} וב-${detectedBpm} BPM (כגון קאונטר-מלודיה, החלפת הרמוניה, וריאציה קצבית/אינסטרומנטלית):
  - category: קטגוריה קצרה (למשל "Counter-Melody", "Harmony", "Rhythm / FX")
  - title: כותרת קצרה בעברית
  - description: הסבר פרקטי בעברית (1-2 משפטים)
  - musicalCue: רמז מוזיקלי מדויק משמאל לימין בסולם ${detectedKey} (למשל מהלך אקורדים, תווי ליווי או תבנית קצב כמו "Am → Fmaj7 → G6" או "16th-note synth ostinato on E–G–A").`;

    const { response, modelUsed } = await generateWithGeminiFallback({
      ai,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            targetLoudnessLufs: { type: Type.STRING },
            mixSuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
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
            melodyIdeas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  musicalCue: { type: Type.STRING },
                },
                required: ["category", "title", "description", "musicalCue"],
              },
            },
          },
          required: [
            "summary",
            "targetLoudnessLufs",
            "mixSuggestions",
            "dspProfile",
            "melodyIdeas",
          ],
        },
      },
    });

    const rawText = (response.text || "")
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();
    const parsed = JSON.parse(rawText) as ParsedProcessPayload;
    const rawDsp = parsed.dspProfile;

    const dspProfile: MakeoverDspProfile = {
      lowGainDb: clamp(Number(rawDsp?.lowGainDb), -9, 9, fallbackDsp.lowGainDb),
      lowFreqHz: Math.round(
        clamp(Number(rawDsp?.lowFreqHz), 60, 220, fallbackDsp.lowFreqHz),
      ),
      midGainDb: clamp(Number(rawDsp?.midGainDb), -8, 8, fallbackDsp.midGainDb),
      midFreqHz: Math.round(
        clamp(Number(rawDsp?.midFreqHz), 400, 4500, fallbackDsp.midFreqHz),
      ),
      midQ: clamp(Number(rawDsp?.midQ), 0.5, 3.5, fallbackDsp.midQ),
      highGainDb: clamp(
        Number(rawDsp?.highGainDb),
        -9,
        9,
        fallbackDsp.highGainDb,
      ),
      highFreqHz: Math.round(
        clamp(Number(rawDsp?.highFreqHz), 5000, 12000, fallbackDsp.highFreqHz),
      ),
      lowpassFreqHz: Math.round(
        clamp(
          Number(rawDsp?.lowpassFreqHz),
          2600,
          20000,
          fallbackDsp.lowpassFreqHz,
        ),
      ),
      lowpassQ: clamp(Number(rawDsp?.lowpassQ), 0.5, 2.8, fallbackDsp.lowpassQ),
      compThresholdDb: clamp(
        Number(rawDsp?.compThresholdDb),
        -30,
        -6,
        fallbackDsp.compThresholdDb,
      ),
      compRatio: clamp(
        Number(rawDsp?.compRatio),
        1.2,
        6.0,
        fallbackDsp.compRatio,
      ),
      makeupGain: clamp(
        Number(rawDsp?.makeupGain),
        0.85,
        1.25,
        fallbackDsp.makeupGain,
      ),
    };

    const melodyIdeas: MakeoverMelodyIdea[] =
      Array.isArray(parsed.melodyIdeas) && parsed.melodyIdeas.length > 0
        ? parsed.melodyIdeas.slice(0, 3).map((item, idx) => ({
            category: item?.category?.trim() || `Idea ${idx + 1}`,
            title: item?.title?.trim() || `רעיון עיבוד ${idx + 1}`,
            description: item?.description?.trim() || "",
            musicalCue: item?.musicalCue?.trim() || undefined,
          }))
        : preset.sampleMelodyTipsHe.slice(0, 3).map((tip, idx) => ({
            category: `Variation ${idx + 1}`,
            title: `הצעת עיבוד ${idx + 1}`,
            description: tip,
          }));

    return NextResponse.json({
      isMock: false,
      modelUsed,
      jobId: `gem_${Date.now().toString(36)}`,
      status: "preview_ready",
      dspSource: "ai",
      processedAudioUrl: null,
      dspProfile,
      summary: parsed.summary?.trim() || preset.sampleSummaryHe,
      targetLoudnessLufs: parsed.targetLoudnessLufs?.trim() || preset.targetLufs,
      mixSuggestions:
        Array.isArray(parsed.mixSuggestions) && parsed.mixSuggestions.length > 0
          ? parsed.mixSuggestions.slice(0, 4)
          : preset.sampleMixTipsHe,
      melodyIdeas,
      generatedAt: new Date().toISOString(),
      message:
        "הניתוח והעיבוד הושלמו על ידי Gemini 3.5 Flash-Lite — פרופיל המיקס מופעל חי על ערוץ B!",
    });
  } catch (err: unknown) {
    console.error("Makeover process error:", err);
    const { message, httpStatus } = formatGeminiErrorResponse(err);
    return NextResponse.json({ error: message }, { status: httpStatus });
  }
}
