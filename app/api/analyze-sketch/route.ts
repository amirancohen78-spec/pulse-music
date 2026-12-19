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
    const {
      creatorRole = "composer",
      audioUrl,
      lyricsText,
      songTitle,
      genre,
      notes,
    } = await request.json();

    if (creatorRole === "lyricist" && !lyricsText?.trim()) {
      return NextResponse.json(
        { error: "נא להזין את מילות השיר או הטקסט הכתוב" },
        { status: 400 },
      );
    }

    if (creatorRole !== "lyricist" && !audioUrl) {
      return NextResponse.json(
        { error: "נא להעלות קובץ אודיו של הסקיצה" },
        { status: 400 },
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contents: any[] = [];

    if (creatorRole !== "lyricist" && audioUrl) {
      const audioRes = await fetch(audioUrl);
      if (!audioRes.ok) {
        throw new Error("לא ניתן לקרוא את קובץ האודיו מהשרת");
      }
      const arrayBuffer = await audioRes.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuffer).toString("base64");
      const mimeType = audioRes.headers.get("content-type") || "audio/mpeg";

      contents.push({
        inlineData: {
          mimeType,
          data: base64Audio,
        },
      });
    }

    const roleInstructions =
      creatorRole === "lyricist"
        ? `המשתמש הוא כותב מילים שהעלה טקסט כתוב בלבד (ללא לחן עדיין).
תפקידך לתת לו ייעוץ מקיף:
- איך להלחין את הטקסט (מבנה מוזיקלי, מקצב BPM מומלץ, אווירה ומלודיה מתאימה לכל חלק).
- איך להפיק ולעבד את השיר (איזה סגנון הפקה, כלים ובנייה ירימו את המילים).
- איך לשווק ולהפיץ את השיר בהצלחה עוד משלב הכתיבה.
מילות השיר שהכותב העלה:
"""
${lyricsText}
"""`
        : creatorRole === "producer"
          ? `המשתמש הוא מפיק ומעבד מוזיקלי שהעלה רצועת אודיו.
תפקידך לנתח את ההפקה, העיבוד, הסאונד, הבנייה והדינמיקה, להשוות ללהיטים דומים שהצליחו, להצביע על נקודות לשיפור בהפקה לפי דקות ושניות, ולבנות אסטרטגיית שיווק והפצה.`
          : `המשתמש הוא מלחין שהעלה סקיצת אודיו (מילים ולחן).
תפקידך לנתח את השיר והמלודיה, להשוות ללהיטים דומים שהצליחו, להצביע על נקודות לשיפור בשיר ובמבנה לפי דקות ושניות, לזהות רגעי שיא קליטים, ולבנות אסטרטגיית שיווק והפצה.`;
    const prompt = `אתה מפיק מוזיקלי בכיר, מלחין, מנהל A&R ואסטרטג שיווק בתעשיית המוזיקה בישראל ובעולם.
${roleInstructions}

פרטים נוספים מהיוצר:
- שם השיר / היוצר: ${songTitle || "לא צוין"}
- ז'אנר / כיוון: ${genre || "לא צוין"}
- הערות מהיוצר: ${notes || "אין"}

ענה בעברית מקצועית, ברורה ומעשית במבנה JSON הבא:
1. overallScore: ציון פוטנציאל הצלחה (1-100).
2. vibeSummary: סיכום והכוונה מרכזית (עבור כותב מילים: כיוון הלחנה והפקה מומלצים; עבור מלחין/מפיק: אבחון מוזיקלי והפקתי).
3. referenceTracks: 3 שירים מוכרים שהצליחו שמתאימים כרפרנס מוזיקלי/הפקתי ומה אפשר ללמוד מהם.
4. improvements: 3-4 המלצות לשיפור והכוונה (עבור כותב מילים: הצעות להלחנה, עיבוד וחיזוק שורות לפי חלקי השיר כמו בית/פזמון; עבור מלחין/מפיק: נקודות שיפור לפי דקות ושניות).
5. catchyHooks: 2-3 רגעי שיא קליטים או שורות מחץ לשיווק ברשתות עם רעיון לסרטון TikTok/Reels.
6. marketingPlan: קהל יעד, קונספט ויזואלי ו-4 צעדים פרקטיים לשיווק והפצה.`;

    contents.push(prompt);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: { type: Type.NUMBER },
            vibeSummary: { type: Type.STRING },
            referenceTracks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  similarityReason: { type: Type.STRING },
                },
                required: ["title", "similarityReason"],
              },
            },
            improvements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timestamp: { type: Type.STRING },
                  area: { type: Type.STRING },
                  suggestion: { type: Type.STRING },
                },
                required: ["timestamp", "area", "suggestion"],
              },
            },
            catchyHooks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timestamp: { type: Type.STRING },
                  hookTitle: { type: Type.STRING },
                  whyItWorks: { type: Type.STRING },
                  videoIdea: { type: Type.STRING },
                },
                required: ["timestamp", "hookTitle", "whyItWorks", "videoIdea"],
              },
            },
            marketingPlan: {
              type: Type.OBJECT,
              properties: {
                targetAudience: { type: Type.STRING },
                visualConcept: { type: Type.STRING },
                launchSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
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

    const analysis = JSON.parse(response.text || "{}");
    return NextResponse.json({ analysis });
  } catch (err: unknown) {
    console.error("AI Analysis Error:", err);
    const message = err instanceof Error ? err.message : "שגיאה בניתוח";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
