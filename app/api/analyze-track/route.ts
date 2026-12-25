import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { title, genre, audioUrl } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GEMINI_API_KEY" },
        { status: 500 },
      );
    }

    const prompt = `אתה מפיק מוזיקלי ומעבד מקצועי.
קיבלת שיר בשם "${title || "ללא שם"}" בז'אנר "${genre || "פופ / ישראלי"}".
קישור לקובץ השיר: ${audioUrl || "לא סופק"}.

החזר תשובה בפורמט JSON תקין בלבד (ללא סימני markdown מסביב) במבנה הבא:
{
  "instruments": ["כלי 1", "כלי 2", "כלי 3", "כלי 4"],
  "chords": "Am - F - C - G (או רצף האקורדים המרכזי של השיר)"
}

הנחיות:
1. ב-instruments כתוב בעברית 3 עד 5 כלי נגינה מרכזיים שמרכיבים את ההפקה של השיר הזה.
2. ב-chords כתוב באנגלית (לפי סימון מוזיקלי מקובל משמאל לימין) את מהלך האקורדים המרכזי של הבית והפזמון בצורה קריאה לנגנים.`;

    const response = await fetch(`https://googleapis.com{apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });

    const data = await response.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      '{"instruments":["גיטרה","פסנתר","תופים"],"chords":"Am - F - C - G"}';

    const parsed = JSON.parse(rawText);
    return NextResponse.json({
      instruments: Array.isArray(parsed.instruments) ? parsed.instruments : [],
      chords: typeof parsed.chords === "string" ? parsed.chords : "",
    });
  } catch (err) {
    console.error("Analyze track error:", err);
    return NextResponse.json(
      { error: "Failed to analyze track" },
      { status: 500 },
    );
  }
}
