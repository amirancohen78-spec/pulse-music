import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";

const MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "מפתח GEMINI_API_KEY חסר בהגדרות השרת." },
        { status: 500 },
      );
    }

    const body = await req.json();
    const lyrics = String(body?.lyrics || "").trim();
    const genre = String(body?.genre || "Pop").trim();
    const mood = String(body?.mood || "Emotional").trim();

    if (lyrics.length < 10) {
      return NextResponse.json(
        { error: "נא להזין לפחות כמה שורות מלל כדי להפיק סקיצה." },
        { status: 400 },
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `You are a top Israeli and international music producer and composer.
Analyze the following song lyrics and produce a complete musical sketch & arrangement blueprint in Hebrew (keep musical chord names and BPM/Key standard).

Genre: ${genre}
Mood: ${mood}
Lyrics:
"""
${lyrics}
"""

Return a structured JSON plan containing:
1. suggestedTitle: A fitting Hebrew/English song title.
2. key: Musical key (e.g., "Am", "Dm", "F#m", "C").
3. bpm: Ideal tempo between 68 and 140.
4. timeSignature: e.g., "4/4".
5. chordProgression: Array of 4 chords for the main loop (e.g., ["Am", "F", "C", "G"]).
6. melodyMidiNotes: Array of 8 MIDI note numbers (between 55 and 76) forming a catchy vocal melody hook matching the key and mood.
7. arrangementNotes: Practical production advice in Hebrew (instruments, beat groove, dynamics).
8. sections: Break the lyrics into structured sections (בית 1, פזמון, גשר וכו') with chords and singing/delivery tips in Hebrew.`;

    let lastError: unknown = null;

    for (const model of MODELS) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  suggestedTitle: { type: Type.STRING },
                  key: { type: Type.STRING },
                  bpm: { type: Type.NUMBER },
                  timeSignature: { type: Type.STRING },
                  chordProgression: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  melodyMidiNotes: {
                    type: Type.ARRAY,
                    items: { type: Type.NUMBER },
                  },
                  arrangementNotes: { type: Type.STRING },
                  sections: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        sectionName: { type: Type.STRING },
                        lyricsExcerpt: { type: Type.STRING },
                        chords: { type: Type.STRING },
                        deliveryTip: { type: Type.STRING },
                      },
                      required: [
                        "sectionName",
                        "lyricsExcerpt",
                        "chords",
                        "deliveryTip",
                      ],
                    },
                  },
                },
                required: [
                  "suggestedTitle",
                  "key",
                  "bpm",
                  "timeSignature",
                  "chordProgression",
                  "melodyMidiNotes",
                  "arrangementNotes",
                  "sections",
                ],
              },
            },
          });

          const text = response.text;
          if (!text) throw new Error("Empty response from Gemini");
          const parsed = JSON.parse(text);
          return NextResponse.json({ sketch: parsed, modelUsed: model });
        } catch (err) {
          lastError = err;
          await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
        }
      }
    }

    console.error("Lyric sketch AI error:", lastError);
    return NextResponse.json(
      { error: "שרתי ה-AI עמוסים כרגע, אנא נסה שוב בעוד מספר שניות." },
      { status: 503 },
    );
  } catch (error) {
    console.error("Lyric sketch route error:", error);
    return NextResponse.json(
      { error: "אירעה שגיאה ביצירת הסקיצה." },
      { status: 500 },
    );
  }
}
