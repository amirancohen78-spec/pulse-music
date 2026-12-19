"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Music, Upload, Trash2, Download, Loader2 } from "lucide-react";

interface Track {
  id: string;
  title: string;
  audio_url: string;
}

export default function FinishedTracksManager({
  artistId,
}: {
  artistId: string;
}) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const loadTracks = async () => {
    const { data } = await supabase
      .from("artist_tracks")
      .select("id, title, audio_url")
      .eq("artist_id", artistId)
      .order("created_at", { ascending: false });
    setTracks((data as Track[]) || []);
  };

  useEffect(() => {
    let active = true;
    supabase
      .from("artist_tracks")
      .select("id, title, audio_url")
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

      const { error: dbErr } = await supabase.from("artist_tracks").insert({
        artist_id: artistId,
        title: title.trim(),
        audio_url: urlData.publicUrl,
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

  const handleDelete = async (id: string) => {
    await supabase.from("artist_tracks").delete().eq("id", id);
    await loadTracks();
  };

  return (
    <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Music className="w-5 h-5 text-emerald-400" />
        <h3 className="text-base font-bold text-white">
          שירים גמורים בעמוד האמן (האזנה לקהל • הורדה לאמן בלבד)
        </h3>
      </div>

      <form
        onSubmit={handleUploadTrack}
        className="flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs text-zinc-400 mb-1">
            שם השיר הגמור
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="לדוגמה: שיר חדש - גרסת מאסטר"
            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
          />
        </div>

        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs text-zinc-400 mb-1">
            קובץ שמע (MP3 / WAV)
          </label>
          <label className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl bg-zinc-950 border border-dashed border-zinc-700 hover:border-emerald-400 text-xs text-zinc-300 cursor-pointer">
            <Upload className="w-4 h-4 text-emerald-400 shrink-0" />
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
          className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>פרסם בעמוד האמן</span>
        </button>
      </form>

      {tracks.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-zinc-800">
          {tracks.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800"
            >
              <span className="text-sm font-semibold text-white truncate">
                {t.title}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={t.audio_url}
                  download={`${t.title}.mp3`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>הורד</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(t.id)}
                  className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 cursor-pointer"
                  title="הסר שיר"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
