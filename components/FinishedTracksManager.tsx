"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Music,
  Upload,
  Trash2,
  Download,
  Loader2,
  Radio,
  Sparkles,
} from "lucide-react";

interface Track {
  id: string;
  title: string;
  audio_url: string;
  include_in_radio?: boolean;
  instruments?: string[] | null;
  chords?: string | null;
}

export default function FinishedTracksManager({
  artistId,
}: {
  artistId: string;
}) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [includeInRadio, setIncludeInRadio] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  const loadTracks = async () => {
    const { data, error } = await supabase
      .from("artist_tracks")
      .select("id, title, audio_url, include_in_radio, instruments, chords")
      .eq("artist_id", artistId)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("Error loading tracks:", error.message);
    }
    setTracks((data as Track[]) || []);
  };

  useEffect(() => {
    let active = true;
    supabase
      .from("artist_tracks")
      .select("id, title, audio_url, include_in_radio, instruments, chords")
      .eq("artist_id", artistId)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (active) setTracks((data as Track[]) || []);
      });
    return () => {
      active = false;
    };
  }, [artistId]);
  const handleUploadTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title.trim()) return;
    setUploading(true);

    try {
      const ext = file.name.split(".").pop() || "mp3";
      const filePath = `${artistId}/finished_${Date.now()}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from("sketches")
        .upload(filePath, file);

      if (uploadErr) {
        alert("שגיאה בהעלאת קובץ השמע: " + uploadErr.message);
        setUploading(false);
        return;
      }

      const { data: urlData } = supabase.storage
        .from("sketches")
        .getPublicUrl(filePath);

      let aiInstruments: string[] = [];
      let aiChords: string | null = null;
      try {
        const aiRes = await fetch("/api/analyze-track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            audioUrl: urlData.publicUrl,
          }),
        });
        if (aiRes.ok) {
          const aiData = await aiRes.json();
          aiInstruments = aiData.instruments || [];
          aiChords = aiData.chords || null;
        }
      } catch {
        // ממשיכים גם אם ה-AI לא זמין זמנית
      }

      const { error: dbErr } = await supabase.from("artist_tracks").insert({
        artist_id: artistId,
        title: title.trim(),
        audio_url: urlData.publicUrl,
        include_in_radio: includeInRadio,
        instruments: aiInstruments,
        chords: aiChords,
      });

      if (dbErr) {
        alert("שגיאה בשמירת השיר במסד הנתונים: " + dbErr.message);
        setUploading(false);
        return;
      }

      setTitle("");
      setFile(null);
      await loadTracks();
    } catch (err: unknown) {
      alert("תקלה: " + (err instanceof Error ? err.message : "שגיאה לא ידועה"));
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyzeExisting = async (track: Track) => {
    setAnalyzingId(track.id);
    try {
      const res = await fetch("/api/analyze-track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: track.title,
          audioUrl: track.audio_url,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert("שגיאה בניתוח AI: " + (data?.error || "תקלה בשרת"));
        return;
      }

      const { error: updateErr } = await supabase
        .from("artist_tracks")
        .update({
          instruments: data.instruments || [],
          chords: data.chords || null,
        })
        .eq("id", track.id);

      if (updateErr) {
        alert("שגיאה בשמירה למסד הנתונים: " + updateErr.message);
        return;
      }

      await loadTracks();
    } catch (err: unknown) {
      alert("תקלה: " + (err instanceof Error ? err.message : "שגיאה לא ידועה"));
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleToggleRadio = async (track: Track) => {
    const nextVal = !track.include_in_radio;
    await supabase
      .from("artist_tracks")
      .update({ include_in_radio: nextVal })
      .eq("id", track.id);
    await loadTracks();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("artist_tracks").delete().eq("id", id);
    await loadTracks();
  };
  return (
    <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="flex items-center gap-2">
        <Music className="h-5 w-5 text-emerald-400" />
        <h3 className="text-base font-bold text-white">
          שירים גמורים בעמוד האמן (האזנה לקהל • הורדה לאמן בלבד)
        </h3>
      </div>

      <form onSubmit={handleUploadTrack} className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[180px] flex-1">
            <label className="mb-1 block text-xs text-zinc-400">
              שם השיר הגמור
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="לדוגמה: שיר חדש - גרסת מאסטר"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="min-w-[200px] flex-1">
            <label className="mb-1 block text-xs text-zinc-400">
              קובץ שמע (MP3 / WAV)
            </label>
            <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-300 hover:border-emerald-400">
              <Upload className="h-4 w-4 shrink-0 text-emerald-400" />
              <span className="truncate">
                {file ? file.name : "בחר קובץ שיר..."}
              </span>
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={uploading || !file || !title.trim()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2 text-sm font-bold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>פרסם בעמוד האמן</span>
          </button>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
          <input
            type="checkbox"
            checked={includeInRadio}
            onChange={(e) => setIncludeInRadio(e.target.checked)}
            className="h-4 w-4 rounded accent-emerald-500"
          />
          <Radio className="h-4 w-4 text-purple-400" />
          <span>שדר את השיר ברקע ב״רדיו המוזיקאים״ של האתר</span>
        </label>
      </form>

      {tracks.length > 0 && (
        <div className="space-y-2.5 border-t border-zinc-800 pt-2">
          {tracks.map((t) => (
            <div
              key={t.id}
              className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="truncate text-sm font-semibold text-white">
                  {t.title}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={analyzingId === t.id}
                    onClick={() => void handleAnalyzeExisting(t)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25 disabled:opacity-50"
                    title="זהה כלי נגינה ואקורדים בעזרת AI"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {analyzingId === t.id ? "מנתח..." : "AI כלים ואקורדים"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleRadio(t)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                      t.include_in_radio
                        ? "border-purple-500/40 bg-purple-500/15 text-purple-300"
                        : "border-zinc-800 bg-zinc-900 text-zinc-500"
                    }`}
                  >
                    <Radio className="h-3.5 w-3.5" />
                    <span>
                      {t.include_in_radio ? "משודר ברדיו" : "לא ברדיו"}
                    </span>
                  </button>

                  <a
                    href={t.audio_url}
                    download={`${t.title}.mp3`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-400"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>הורד</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDelete(t.id)}
                    className="cursor-pointer rounded-lg bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20"
                    title="הסר שיר"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {((t.instruments && t.instruments.length > 0) || t.chords) && (
                <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-2 text-xs">
                  {t.instruments && t.instruments.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-zinc-400">כלים:</span>
                      {t.instruments.map((inst, idx) => (
                        <span
                          key={idx}
                          className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300"
                        >
                          🎸 {inst}
                        </span>
                      ))}
                    </div>
                  )}
                  {t.chords && (
                    <span
                      dir="ltr"
                      className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-purple-200"
                    >
                      🎹 {t.chords}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
