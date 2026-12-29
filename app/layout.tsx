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

    const prompt = `אתה מומחה לסנכרון כתוביות (LRC / Subtitles) לשירים בעברית ובאנגלית.
אורך השיר המלא הוא ${durationSec > 0 ? durationSec.toFixed(1) : "כמה"} שניות.
האזן לכל השיר מתחילתו ועד סופו, ואתר עבור כל אחת מ-${lines.length} השורות הבאות לפי הסדר:
- "time": השנייה המדויקת שבה הזמר מתחיל לשיר את השורה.
- "endTime": השנייה המדויקת שבה הזמר מסיים לשיר את השורה (חשוב במיוחד כשיש הפסקה או קטע נגינה לפני השורה הבאה).

${lines.map((line, idx) => `${idx}: ${line}`).join("\n")}

חוקים קריטיים:
1. החזר מערך JSON באורך של בדיוק ${lines.length} איברים (איבר לכל אינדקס מ-0 עד ${lines.length - 1}).
2. אל תדלג על אף שורה ואל תעצור באמצע השיר.
3. הזמנים חייבים להיות בסדר עולה ובתוך טווח אורך השיר (0 עד ${durationSec > 0 ? durationSec.toFixed(1) : 360}).
4. מבנה הפלט המדויק (JSON בלבד ללא markdown):
[
  { "index": 0, "time": 12.4, "endTime": 15.8 }
]`;

    const host = ["generativelanguage", "googleapis", "com"].join(".");
    const models = [
      "gemini-3.5-flash-lite",
      "gemini-2.5-flash-lite",
      "gemini-3.5-flash",
    ];

    let data: Record<string, unknown> | null = null;
    let lastError = "המודל עמוס כרגע, נסה שוב בעוד מספר שניות.";

    for (const model of models) {
      const endpoint = `https://${host}/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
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

      const resText = await geminiRes.text();
      if (geminiRes.ok) {
        try {
          data = JSON.parse(resText);
          break;
        } catch {
          lastError = "תשובה לא תקינה מהמודל";
        }
      } else {
        try {
          const errJson = JSON.parse(resText);
          lastError = errJson?.error?.message || lastError;
        } catch {
          lastError = `שגיאת שרת (${geminiRes.status})`;
        }
      }
    }

    if (!data) {
      return NextResponse.json({ error: lastError }, { status: 503 });
    }

    const candidates =
      (data.candidates as Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>) || [];
    const rawText = candidates[0]?.content?.parts?.[0]?.text || "[]";

    const startIdx = rawText.indexOf("[");
    const endIdx = rawText.lastIndexOf("]");
    const cleanJsonStr =
      startIdx !== -1 && endIdx !== -1
        ? rawText.slice(startIdx, endIdx + 1)
        : "[]";

    const parsed: { index?: number; time?: number; endTime?: number }[] =
      JSON.parse(cleanJsonStr);

    let lastTime = 0;
    const syncedLines = lines.map((originalText, idx) => {
      const found = parsed.find((item) => item.index === idx) || parsed[idx];
      let t = typeof found?.time === "number" ? found.time : lastTime + 2.5;
      if (t < lastTime) t = lastTime + 0.4;

      const nextFound = parsed[idx + 1];
      const nextStart =
        typeof nextFound?.time === "number"
          ? nextFound.time
          : durationSec || t + 5;

      let endT =
        typeof found?.endTime === "number" && found.endTime > t
          ? found.endTime
          : Math.min(t + 4.5, nextStart);

      if (endT > nextStart) endT = nextStart;
      lastTime = t;

      return { text: originalText, time: t, endTime: endT };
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
