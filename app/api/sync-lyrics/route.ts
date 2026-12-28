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

    const prompt = `אתה מומחה לסנכרון כתוביות (LRC / Lyric Sync) לשירים בעברית ובאנגלית.
האזן היטב לקובץ השיר המצורף, ואתר את השנייה המדויקת (בפורמט עשרוני, למשל 12.4) שבה הזמר מתחיל לשיר כל אחת מהשורות הבאות לפי הסדר:

${lines.map((line, idx) => `${idx + 1}. ${line}`).join("\n")}

החזר אך ורק מערך JSON תקני (ללא טקסט נוסף, ללא סימני markdown) במבנה הבא:
[
  { "text": "השורה המדויקת", "time": 12.4 }
]
ודא שכל שורה מהרשימה מופיעה פעם אחת לפי הסדר, ושהזמנים עולים בהתאמה אמיתית לשירה בקובץ האודיו.`;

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
          temperature: 0.1,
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
    const parsed = JSON.parse(rawText);

    return NextResponse.json({ syncedLines: parsed });
  } catch (err: unknown) {
    console.error("Sync lyrics error:", err);
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `שגיאה בעיבוד סנכרון המילים: ${detail}` },
      { status: 500 },
    );
  }
}
