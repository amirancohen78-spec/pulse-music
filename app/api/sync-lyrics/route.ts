import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const apiKey =
      process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY חסר בהגדרות השרת" },
        { status: 500 },
      );
    }

    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;
    const lyricsRaw = (formData.get("lyrics") as string) || "";
    const durationSec = Number(formData.get("duration") || 0);

    if (!audioFile || !lyricsRaw.trim()) {
      return NextResponse.json(
        { error: "חסר קובץ אודיו או מילות שיר" },
        { status: 400 },
      );
    }

    const lines = lyricsRaw
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const arrayBuffer = await audioFile.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = audioFile.type || "audio/wav";

    const prompt = `אתה מומחה לסנכרון כתוביות (LRC) לשירים בעברית ובאנגלית.
אורך השיר המלא הוא ${durationSec > 0 ? durationSec.toFixed(1) : "כמה"} שניות.
האזן לכל השיר מתחילתו ועד סופו, ואתר את השנייה המדויקת (מספר עשרוני, למשל 14.2) שבה הזמר מתחיל לשיר כל אחת מ-${lines.length} השורות הבאות לפי הסדר:

${lines.map((line, idx) => `${idx}: ${line}`).join("\n")}

חוקים קריטיים:
1. החזר מערך JSON באורך של בדיוק ${lines.length} איברים (איבר לכל אינדקס מ-0 עד ${lines.length - 1}).
2. אל תדלג על אף שורה ואל תעצור באמצע השיר.
3. הזמנים ("time") חייבים להיות בסדר עולה ובתוך טווח אורך השיר (0 עד ${durationSec > 0 ? durationSec.toFixed(1) : 300}).
4. מבנה הפלט המדויק (JSON בלבד ללא markdown):
[
  { "index": 0, "time": 12.4 }
]`;

    const host = ["generativelanguage", "googleapis", "com"].join(".");
    const endpoint = `https://${host}/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Audio,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.05,
          responseMimeType: "application/json",
        },
      }),
    });

    const data = await geminiRes.json();
    if (!geminiRes.ok) {
      return NextResponse.json(
        { error: data?.error?.message || "שגיאה בפנייה ל-Gemini" },
        { status: 500 },
      );
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
    const parsed: { index?: number; time?: number }[] = JSON.parse(rawText);

    // מיפוי מדויק חזרה למילות המקור של האמן כדי שלא תשתנה אף מילה
    let lastTime = 0;
    const syncedLines = lines.map((originalText, idx) => {
      const found = parsed.find((item) => item.index === idx) || parsed[idx];
      let t = typeof found?.time === "number" ? found.time : lastTime + 2.5;
      if (t < lastTime) t = lastTime + 0.5;
      lastTime = t;
      return { text: originalText, time: t };
    });

    return NextResponse.json({ syncedLines });
  } catch (err: unknown) {
    console.error("Sync lyrics error:", err);
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `שגיאה בעיבוד סנכרון המילים: ${detail}` },
      { status: 500 },
    );
  }
}
