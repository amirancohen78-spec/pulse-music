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
  Edit3,
  Save,
  X,
} from "lucide-react";

interface Track {
  id: string;
  title: string;
  audio_url: string;
  cover_url?: string | null;
  story_and_press?: string | null;
  lyricist?: string | null;
  composer?: string | null;
  arranger?: string | null;
  lyrics?: string | null;
  spotify_url?: string | null;
  youtube_url?: string | null;
  apple_music_url?: string | null;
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

  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [savingDetails, setSavingDetails] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const loadTracks = async () => {
    const { data, error } = await supabase
      .from("artist_tracks")
      .select("*")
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
      .select("*")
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

  const handleCoverUpload = async (fileObj: File) => {
    if (!editingTrack) return;
    setUploadingCover(true);
    try {
      const ext = fileObj.name.split(".").pop() || "jpg";
      const filePath = `${artistId}/track_cover_${editingTrack.id}_${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("sketches")
        .upload(filePath, fileObj);
      if (error) {
        alert("שגיאה בהעלאת עטיפה: " + error.message);
      } else {
        const { data } = supabase.storage
          .from("sketches")
          .getPublicUrl(filePath);
        setEditingTrack({ ...editingTrack, cover_url: data.publicUrl });
      }
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSaveTrackDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrack) return;
    setSavingDetails(true);

    const { error } = await supabase
      .from("artist_tracks")
      .update({
        title: editingTrack.title,
        cover_url: editingTrack.cover_url || null,
        story_and_press: editingTrack.story_and_press || null,
        lyricist: editingTrack.lyricist || null,
        composer: editingTrack.composer || null,
        arranger: editingTrack.arranger || null,
        instruments: editingTrack.instruments || [],
        lyrics: editingTrack.lyrics || null,
        chords: editingTrack.chords || null,
        spotify_url: editingTrack.spotify_url || null,
        youtube_url: editingTrack.youtube_url || null,
        apple_music_url: editingTrack.apple_music_url || null,
      })
      .eq("id", editingTrack.id);

    setSavingDetails(false);
    if (!error) {
      setEditingTrack(null);
      await loadTracks();
    } else {
      alert("שגיאה בשמירת פרטי השיר: " + error.message);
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
          ניהול גלריית שירים גמורים (עמוד שיר, מילים, אקורדים וקרדיטים)
        </h3>
      </div>

      {/* טופס העלאת שיר חדש */}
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
              placeholder="לדוגמה: הצייר משוגע - מאסטר"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="min-w-[180px] flex-1">
            <label className="mb-1 block text-xs text-zinc-400">
              קובץ שמע (MP3 / WAV)
            </label>
            <input
              type="file"
              required
              accept="audio/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pb-2">
            <input
              type="checkbox"
              checked={includeInRadio}
              onChange={(e) => setIncludeInRadio(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-950 text-emerald-500"
            />
            <span>כלול ברדיו המוזיקאים</span>
          </label>

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-sm font-bold text-zinc-950 cursor-pointer disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            <span>{uploading ? "מעלה ומנתח AI..." : "העלה לגלריה"}</span>
          </button>
        </div>
      </form>

      {/* טופס עריכת פרטי עמוד שיר מלאים */}
      {editingTrack && (
        <form
          onSubmit={handleSaveTrackDetails}
          className="p-5 rounded-2xl bg-zinc-950 border border-emerald-500/40 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <h4 className="text-sm font-extrabold text-emerald-400">
              עריכת עמוד שיר: {editingTrack.title}
            </h4>
            <button
              type="button"
              onClick={() => setEditingTrack(null)}
              className="p-1 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                שם השיר
              </label>
              <input
                type="text"
                required
                value={editingTrack.title}
                onChange={(e) =>
                  setEditingTrack({ ...editingTrack, title: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                תמונת עטיפה לסינגל
              </label>
              <div className="flex items-center gap-2">
                {editingTrack.cover_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={editingTrack.cover_url}
                    alt="Cover"
                    className="w-10 h-10 rounded-lg object-cover border border-zinc-700"
                  />
                )}
                <label className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-dashed border-emerald-500/40 text-xs text-emerald-300 cursor-pointer text-center">
                  {uploadingCover ? "מעלה..." : "העלה תמונת עטיפה"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      e.target.files?.[0] &&
                      handleCoverUpload(e.target.files[0])
                    }
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                מילים (כותב/ת)
              </label>
              <input
                type="text"
                placeholder="לדוגמה: עמירן כהן"
                value={editingTrack.lyricist || ""}
                onChange={(e) =>
                  setEditingTrack({ ...editingTrack, lyricist: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                לחן (מלחין/ה)
              </label>
              <input
                type="text"
                placeholder="לדוגמה: עמירן כהן"
                value={editingTrack.composer || ""}
                onChange={(e) =>
                  setEditingTrack({ ...editingTrack, composer: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                עיבוד והפקה מוזיקלית
              </label>
              <input
                type="text"
                placeholder="שם המעבד / המפיק"
                value={editingTrack.arranger || ""}
                onChange={(e) =>
                  setEditingTrack({ ...editingTrack, arranger: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                כלי נגינה שהשתתפו (מופרד בפסיקים)
              </label>
              <input
                type="text"
                placeholder="גיטרה אקוסטית, פסנתר, תופים, בס"
                value={(editingTrack.instruments || []).join(", ")}
                onChange={(e) =>
                  setEditingTrack({
                    ...editingTrack,
                    instruments: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              הסיפור מאחורי השיר + קטע מהעיתונות / ביקורות
            </label>
            <textarea
              rows={3}
              placeholder="ספר לקהל ולעיתונאים על ההשראה לשיר, או הדבק ציטוט מכתבה..."
              value={editingTrack.story_and_press || ""}
              onChange={(e) =>
                setEditingTrack({
                  ...editingTrack,
                  story_and_press: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                מילות השיר המלאות
              </label>
              <textarea
                rows={5}
                placeholder="הדבק כאן את מילות השיר..."
                value={editingTrack.lyrics || ""}
                onChange={(e) =>
                  setEditingTrack({ ...editingTrack, lyrics: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                אקורדים לנגנים (Chords)
              </label>
              <textarea
                rows={5}
                dir="ltr"
                placeholder={"Am | F | C | G\nפזמון: Dm | Am | E7 | Am"}
                value={editingTrack.chords || ""}
                onChange={(e) =>
                  setEditingTrack({ ...editingTrack, chords: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="url"
              dir="ltr"
              placeholder="Spotify URL"
              value={editingTrack.spotify_url || ""}
              onChange={(e) =>
                setEditingTrack({
                  ...editingTrack,
                  spotify_url: e.target.value,
                })
              }
              className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
            />
            <input
              type="url"
              dir="ltr"
              placeholder="YouTube URL"
              value={editingTrack.youtube_url || ""}
              onChange={(e) =>
                setEditingTrack({
                  ...editingTrack,
                  youtube_url: e.target.value,
                })
              }
              className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
            />
            <input
              type="url"
              dir="ltr"
              placeholder="Apple Music URL"
              value={editingTrack.apple_music_url || ""}
              onChange={(e) =>
                setEditingTrack({
                  ...editingTrack,
                  apple_music_url: e.target.value,
                })
              }
              className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingTrack(null)}
              className="px-4 py-2 rounded-xl bg-zinc-800 text-xs text-zinc-300 cursor-pointer"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={savingDetails}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingDetails ? "שומר..." : "שמור פרטי עמוד שיר"}</span>
            </button>
          </div>
        </form>
      )}

      {/* רשימת השירים הקיימים */}
      <div className="space-y-2.5">
        {tracks.map((track) => (
          <div
            key={track.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              {track.cover_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={track.cover_url}
                  alt={track.title}
                  className="w-11 h-11 rounded-lg object-cover border border-zinc-700 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                  <Music className="w-5 h-5 text-emerald-400" />
                </div>
              )}

              <div className="min-w-0">
                <div className="font-bold text-sm text-white truncate">
                  {track.title}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">
                  {track.lyricist ? `מילים: ${track.lyricist} • ` : ""}
                  {track.instruments?.length
                    ? `כלים: ${track.instruments.join(", ")}`
                    : "לחץ על 'ערוך עמוד שיר' להוספת מילים, אקורדים וקרדיטים"}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditingTrack(track)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 px-2.5 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>ערוך עמוד שיר</span>
              </button>

              <button
                type="button"
                disabled={analyzingId === track.id}
                onClick={() => handleAnalyzeExisting(track)}
                className="inline-flex items-center gap-1 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 px-2.5 py-1.5 text-xs font-bold text-purple-300 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {analyzingId === track.id ? "מנתח..." : "זיהוי כלים AI"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleRadio(track)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold border cursor-pointer ${
                  track.include_in_radio
                    ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    : "bg-zinc-900 text-zinc-500 border-zinc-800"
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{track.include_in_radio ? "ברדיו" : "מושהה"}</span>
              </button>

              <a
                href={track.audio_url}
                download
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-zinc-900 hover:bg-zinc-800 p-1.5 text-zinc-300"
                title="הורד קובץ שמע"
              >
                <Download className="w-4 h-4" />
              </a>

              <button
                type="button"
                onClick={() => handleDelete(track.id)}
                className="rounded-lg bg-red-500/10 hover:bg-red-500/20 p-1.5 text-red-400 cursor-pointer"
                title="מחק"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
