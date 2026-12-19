import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "חסר מפתח GEMINI_API_KEY בהגדרות השרת" },
        { status: 500 },
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const { audioUrl, songTitle, genre, notes } = await request.json();

    if (!audioUrl) {
      return NextResponse.json(
        { error: "חסר קישור לקובץ האודיו של הסקיצה" },
        { status: 400 },
      );
    }

    const audioRes = await fetch(audioUrl);
    if (!audioRes.ok) {
      throw new Error("לא ניתן לקרוא את קובץ האודיו מהשרת");
    }
    const arrayBuffer = await audioRes.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = audioRes.headers.get("content-type") || "audio/mpeg";

    const prompt = `אתה מפיק מוזיקלי בכיר, מנהל A&R ואסטרטג שיווק דיגיטלי בתעשיית המוזיקה בישראל ובעולם.
האזן היטב לסקיצת השיר המצורפת ונתח אותה לעומק עבור האמן.
פרטי השיר מהאמן:
- שם השיר / אמן: ${songTitle || "לא צוין"}
- ז'אנר משוער: ${genre || "לא צוין"}
- הערות או מילים מהאמן: ${notes || "אין"}

הנחיות מדויקות לניתוח (ענה בעברית מקצועית, ברורה ומעשית):
1. referenceTracks: אתר 3-4 שירים מוכרים שהצליחו (בישראל או בעולם) שיושבים על אותו DNA מוזיקלי (קצב, וייב, הפקה או ז'אנר), והסבר מה הופך אותם ללהיטים ומה אפשר ללמוד מהם.
2. improvements: תן 3-4 המלצות קונקרטיות לשיפור הסקיצה לפני שהיא יוצאת (למשל: אורך פתיח, כניסת פזמון, דינמיקה, מיקס/שירה) עם חותמת זמן משוערת (למשל 0:35).
3. catchyHooks: זהה 2-3 רגעי שיא קליטים וממכרים בשיר (עם חותמת זמן מדויקת כמו 0:48-1:03), הסבר למה הם תופסים את האוזן, ותן כותרת קצרה לקמפיין עבור כל Hook.
4. marketingPlan: בנה תוכנית שיווק מעשית להצלחת השיר (קונספט ויזואלי, 3 רעיונות לסרטוני TikTok/Reels/Shorts, ואסטרטגיית טרום-השקה Pre-Save מול יום היציאה).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          inlineData: {
            mimeType,
            data: base64Audio,
          },
        },
        prompt,
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: {
              type: Type.NUMBER,
              description: "ציון פוטנציאל להיט מ-1 עד 100",
            },
            vibeSummary: {
              type: Type.STRING,
              description: "סיכום קצר של האווירה, הקצב והסגנון",
            },
            referenceTracks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "שם השיר והאמן" },
                  similarityReason: {
                    type: Type.STRING,
                    description: "הדמיון המוזיקלי ומה גרם להצלחתו",
                  },
                },
                required: ["title", "similarityReason"],
              },
            },
            improvements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timestamp: {
                    type: Type.STRING,
                    description: "חותמת זמן בשיר (למשל 0:40)",
                  },
                  area: {
                    type: Type.STRING,
                    description: "תחום השיפור (מבנה / הפקה / שירה)",
                  },
                  suggestion: {
                    type: Type.STRING,
                    description: "ההמלצה לשיפור",
                  },
                },
                required: ["timestamp", "area", "suggestion"],
              },
            },
            catchyHooks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timestamp: {
                    type: Type.STRING,
                    description: "טווח שניות (למשל 0:50-1:05)",
                  },
                  hookTitle: {
                    type: Type.STRING,
                    description: "שם קצר לקמפיין",
                  },
                  whyItWorks: {
                    type: Type.STRING,
                    description: "למה הקטע קליט ועוצר גלילה",
                  },
                  videoIdea: {
                    type: Type.STRING,
                    description: "רעיון מדויק לסרטון TikTok/Reels על הקטע הזה",
                  },
                },
                required: ["timestamp", "hookTitle", "whyItWorks", "videoIdea"],
              },
            },
            marketingPlan: {
              type: Type.OBJECT,
              properties: {
                targetAudience: {
                  type: Type.STRING,
                  description: "קהל היעד המדויק",
                },
                visualConcept: {
                  type: Type.STRING,
                  description: "קונספט ויזואלי מומלץ לעטיפה ולסרטונים",
                },
                launchSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "4-5 צעדים פרקטיים להשקה מנצחת",
                },
              },
              required: ["targetAudience", "visualConcept", "launchSteps"],
            },
          },
          required: [
            "overallScore",
            "vibeSummary",
            "referenceTracks",
            "improvements",
            "catchyHooks",
            "marketingPlan",
          ],
        },
      },
    });

    const resultText = response.text || "{}";
    const analysis = JSON.parse(resultText);

    return NextResponse.json({ analysis });
  } catch (err: unknown) {
    console.error("AI Sketch Analysis Error:", err);
    const message = err instanceof Error ? err.message : "שגיאה בניתוח הסקיצה";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
