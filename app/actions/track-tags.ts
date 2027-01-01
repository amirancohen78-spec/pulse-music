"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { UpsertTrackTagsInput } from "@/lib/types";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

export async function generateTrackTagsWithAI(input: {
  artistId: string;
  title: string;
  lyrics: string;
  genreHint?: string;
  artistSlug?: string;
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("חסר מפתח GEMINI_API_KEY בהגדרות השרת");
  }

  const prompt = `
אתה מפיק מוזיקלי, מלחין ומעבד בכיר. נתח את השיר הבא והחזר אך ורק אובייקט JSON תקין (ללא טקסט מסביב וללא Markdown):
{
  "bpm": 88,
  "musicalKey": "Am",
  "timeSignature": "4/4",
  "leadInstruments": ["שירה (Lead Vocal)", "גיטרה אקוסטית (Acoustic Guitar)"],
  "secondaryInstruments": ["תופים (Drums)", "גיטרה בס (Bass Guitar)"],
  "chordProgression": ["Am", "F", "C", "G"],
  "sections": [
    {
      "name": "בית א'",
      "chords": ["Am", "F", "C", "G"],
      "leadInstruments": ["גיטרה אקוסטית", "שירה"],
      "secondaryInstruments": ["פסנתר רך"]
    }
  ]
}

שם השיר: ${input.title}
סגנון משוער: ${input.genreHint ?? "פופ / רוק ישראלי"}
מילות השיר:
${input.lyrics}
`;

  const res = await fetch(`https://googleapis.com{apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });

  if (!res.ok) {
    throw new Error("שגיאה בקריאה למנוע Gemini AI");
  }

  const payload = await res.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
  const parsed = JSON.parse(rawText);

  const record: UpsertTrackTagsInput = {
    artistId: input.artistId,
    title: input.title,
    bpm: parsed.bpm ?? null,
    musicalKey: parsed.musicalKey ?? null,
    timeSignature: parsed.timeSignature ?? "4/4",
    leadInstruments: parsed.leadInstruments ?? [],
    secondaryInstruments: parsed.secondaryInstruments ?? [],
    chordProgression: parsed.chordProgression ?? [],
    sections: parsed.sections ?? [],
    tagSource: "ai_generated",
    isVerified: false,
  };

  return saveTrackTags(record, input.artistSlug);
}

export async function saveTrackTags(
  input: UpsertTrackTagsInput,
  artistSlug?: string,
) {
  const { data, error } = await supabaseAdmin
    .from("tracks")
    .insert({
      artist_id: input.artistId,
      title: input.title,
      bpm: input.bpm ?? null,
      musical_key: input.musicalKey ?? null,
      time_signature: input.timeSignature ?? "4/4",
      lead_instruments: input.leadInstruments,
      secondary_instruments: input.secondaryInstruments,
      chord_progression: input.chordProgression,
      sections: input.sections,
      tag_source: input.tagSource ?? "ai_generated",
      is_verified: input.isVerified ?? false,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`שגיאה בשמירת התגיות: ${error.message}`);
  }

  if (artistSlug) revalidatePath(`/${artistSlug}`);
  revalidatePath("/dashboard");
  return data;
}

export async function verifyAndPinTrackTags(
  trackId: string,
  updates: Partial<UpsertTrackTagsInput>,
  artistSlug?: string,
) {
  const { data, error } = await supabaseAdmin
    .from("tracks")
    .update({
      bpm: updates.bpm,
      musical_key: updates.musicalKey,
      time_signature: updates.timeSignature,
      lead_instruments: updates.leadInstruments,
      secondary_instruments: updates.secondaryInstruments,
      chord_progression: updates.chordProgression,
      sections: updates.sections,
      tag_source: "hybrid",
      is_verified: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", trackId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`שגיאה באימות ונעיצת התגיות: ${error.message}`);
  }

  if (artistSlug) revalidatePath(`/${artistSlug}`);
  revalidatePath("/dashboard");
  return data;
}
export async function deleteTrackTags(trackId: string, artistSlug?: string) {
  const { error } = await supabaseAdmin
    .from("tracks")
    .delete()
    .eq("id", trackId);

  if (error) {
    throw new Error(`שגיאה במחיקת השיר: ${error.message}`);
  }

  if (artistSlug) revalidatePath(`/${artistSlug}`);
  revalidatePath("/dashboard");
  return { success: true };
}
