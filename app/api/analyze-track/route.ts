import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { title, genre, audioUrl } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GEMINI_API_KEY in Vercel" },
        { status: 500 },
      );
    }

    const prompt = `אתה מפיק מוזיקלי ומעבד מקצועי.
קיבלת שיר בשם "${title || "ללא שם"}" בז'אנר "${genre || "פופ / ישראלי"}".
קישור לקובץ השיר: ${audioUrl || "לא סופק"}.

החזר תשובה בפורמט JSON תקין בלבד (ללא סימני markdown מסביב) במבנה הבא:
{
  "instruments": ["כלי 1", "כלי 2", "כלי 3", "כלי 4"],
  "chords": "Am - F - C - G"
}

הנחיות:
1. ב-instruments כתוב בעברית 3 עד 5 כלי נגינה מרכזיים שמרכיבים את ההפקה של השיר הזה.
2. ב-chords כתוב באנגלית (לפי סימון מוזיקלי מקובל משמאל לימין) את מהלך האקורדים המרכזי של הבית והפזמון בצורה קריאה לנגנים.`;

    const host = ["generativelanguage", "googleapis", "com"].join(".");
    const path = "/v1beta/models/gemini-3.5-flash-lite:generateContent";
    const endpoint = `https://${host}${path}?key=${apiKey}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const apiErr = data?.error?.message || "Gemini API error";
      return NextResponse.json({ error: apiErr }, { status: 500 });
    }

    const rawText: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    const cleaned = rawText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(cleaned);
    return NextResponse.json({
      instruments: Array.isArray(parsed.instruments) ? parsed.instruments : [],
      chords: typeof parsed.chords === "string" ? parsed.chords : "",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to analyze track";
    console.error("Analyze track error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
