"use client";

import { useState } from "react";
import { Loader2, Music2, Sparkles, Wand2 } from "lucide-react";
import { generateTrackTagsWithAI } from "@/app/actions/track-tags";
import { TrackAudioTags } from "@/lib/types";
import { TrackTagsCard } from "./TrackTagsCard";

interface TrackTagGeneratorFormProps {
  artistId: string;
  artistSlug: string;
  onCreated?: () => void;
}

export function TrackTagGeneratorForm({
  artistId,
  artistSlug,
  onCreated,
}: TrackTagGeneratorFormProps) {
  const [title, setTitle] = useState("");
  const [genreHint, setGenreHint] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdTrack, setCreatedTrack] = useState<TrackAudioTags | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !lyrics.trim()) return;

    setLoading(true);
    setErrorMsg(null);
    setCreatedTrack(null);

    try {
      const result = await generateTrackTagsWithAI({
        artistId,
        title: title.trim(),
        lyrics: lyrics.trim(),
        genreHint: genreHint.trim() || undefined,
        artistSlug,
      });

      setCreatedTrack(result as TrackAudioTags);
      setTitle("");
      setGenreHint("");
      setLyrics("");
      onCreated?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "אירעה שגיאה בניתוח השיר, נסה שוב בעוד רגע.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <section
      dir="rtl"
      className="rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-zinc-900/90 to-zinc-950 p-5 sm:p-6 shadow-xl space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Music2 className="h-5 w-5" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-300">
              <Sparkles className="h-3 w-3" />
              <span>AI REPERTOIRE TAGGER</span>
            </span>
            <h2 className="text-lg font-black text-white">
              הוספת שיר ותיוג אקורדים וכלי נגינה אוטומטי
            </h2>
          </div>
        </div>
      </div>

      <form onSubmit={handleGenerate} className="space-y-4">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              שם השיר *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="לדוגמה: היכן אמצא"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              סגנון מוזיקלי / אווירה (אופציונלי)
            </label>
            <input
              type="text"
              value={genreHint}
              onChange={(e) => setGenreHint(e.target.value)}
              placeholder="לדוגמה: בלדת רוק / פופ אקוסטי 88 BPM"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-zinc-300">
            מילות השיר (חולק לבתים ופזמונים) *
          </label>
          <textarea
            rows={5}
            required
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            placeholder="הדבק כאן את מילות השיר כדי שה-AI יזהה קצב, סולם, אקורדים וכלי נגינה לכל מקטע..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-400 px-6 py-2.5 text-xs font-black text-zinc-950 shadow-lg shadow-emerald-500/20 transition disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Wand2 className="h-4 w-4" />
          )}
          <span>
            {loading
              ? "מנתח קצב, אקורדים וכלים..."
              : "נתח ותייג שיר לעמוד האמן"}
          </span>
        </button>
      </form>

      {createdTrack && (
        <div className="space-y-2 border-t border-zinc-800 pt-4">
          <p className="text-xs font-bold text-emerald-400">
            התיוג נשמר ופורסם בעמוד האמן! ניתן ללחוץ על &quot;אמת ונעץ&quot; כדי
            לסמן כמאומת:
          </p>
          <TrackTagsCard
            track={createdTrack}
            canEdit={true}
            artistSlug={artistSlug}
          />
        </div>
      )}
    </section>
  );
}
