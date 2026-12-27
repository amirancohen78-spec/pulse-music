"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Play, Pause, Upload, Trash2, Clock, Sparkles } from "lucide-react";

interface DemoTrack {
  id: string;
  user_id: string;
  artist_slug: string;
  title: string;
  audio_url: string;
  question_prompt: string;
}

interface DemoComment {
  id: string;
  demo_id: string;
  author_name: string;
  timestamp_seconds: number;
  comment_text: string;
}

function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function DemoFeedbackPlayer({
  artistSlug,
}: {
  artistSlug: string;
}) {
  const [demos, setDemos] = useState<DemoTrack[]>([]);
  const [selectedDemo, setSelectedDemo] = useState<DemoTrack | null>(null);
  const [comments, setComments] = useState<DemoComment[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // מצב נגן
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // תגובה חדשה
  const [authorName, setAuthorName] = useState("");
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  // העלאת דמו (לאמן)
  const [showUpload, setShowUpload] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newPrompt, setNewPrompt] = useState(
    "מה דעתכם על הסקיצה? אשמח להערות לפי שניות!",
  );
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
    });
    void loadDemos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistSlug]);

  async function loadDemos() {
    const { data } = await supabase
      .from("demo_tracks")
      .select("*")
      .eq("artist_slug", artistSlug)
      .order("created_at", { ascending: false });

    if (data && data.length > 0) {
      setDemos(data);
      setSelectedDemo(data[0]);
      void loadComments(data[0].id);
    } else {
      setDemos([]);
      setSelectedDemo(null);
    }
  }

  async function loadComments(demoId: string) {
    const { data } = await supabase
      .from("demo_comments")
      .select("*")
      .eq("demo_id", demoId)
      .order("timestamp_seconds", { ascending: true });

    setComments(data || []);
  }
  function togglePlay() {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      void audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  }

  function jumpToSecond(sec: number) {
    if (!audioRef.current) return;
    audioRef.current.currentTime = sec;
    setCurrentTime(sec);
    void audioRef.current.play();
    setIsPlaying(true);
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDemo || !commentText.trim()) return;
    setSubmittingComment(true);

    const { error } = await supabase.from("demo_comments").insert({
      demo_id: selectedDemo.id,
      author_name: authorName.trim() || "מאזין אנונימי",
      timestamp_seconds: Math.floor(currentTime),
      comment_text: commentText.trim(),
    });

    setSubmittingComment(false);
    if (!error) {
      setCommentText("");
      void loadComments(selectedDemo.id);
    }
  }

  async function handleUploadDemo(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUserId || !audioFile || !newTitle.trim()) return;
    setUploading(true);

    const fileExt = audioFile.name.split(".").pop();
    const filePath = `${currentUserId}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("demos")
      .upload(filePath, audioFile);

    if (uploadError) {
      alert("שגיאה בהעלאת הקובץ: " + uploadError.message);
      setUploading(false);
      return;
    }

    const { data: publicUrlData } = supabase.storage
      .from("demos")
      .getPublicUrl(filePath);

    const { error: dbError } = await supabase.from("demo_tracks").insert({
      user_id: currentUserId,
      artist_slug: artistSlug,
      title: newTitle.trim(),
      audio_url: publicUrlData.publicUrl,
      question_prompt: newPrompt.trim(),
    });

    setUploading(false);
    if (!dbError) {
      setNewTitle("");
      setAudioFile(null);
      setShowUpload(false);
      void loadDemos();
    }
  }

  async function handleDeleteDemo(id: string) {
    if (!confirm("למחוק את הסקיצה הזו?")) return;
    await supabase.from("demo_tracks").delete().eq("id", id);
    void loadDemos();
  }

  if (demos.length === 0 && !currentUserId) return null;
  return (
    <section
      dir="rtl"
      className="my-8 rounded-3xl border border-purple-500/30 bg-zinc-900/90 p-6 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-400" />
          <h2 className="text-xl font-black text-white">
            חדר סקיצות ומשוב חי 🎧
          </h2>
        </div>

        {currentUserId && (
          <button
            type="button"
            onClick={() => setShowUpload(!showUpload)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{showUpload ? "סגור טופס העלאה" : "העלה סקיצה חדשה"}</span>
          </button>
        )}
      </div>

      {showUpload && currentUserId && (
        <form
          onSubmit={handleUploadDemo}
          className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-3"
        >
          <input
            type="text"
            required
            placeholder="שם הסקיצה (למשל: שיר חדש - גרסת פסנתר)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="שאלה למאזינים (למשל: איך נשמע הפזמון?)"
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
          />
          <input
            type="file"
            accept="audio/*"
            required
            onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-zinc-400 file:ml-3 file:rounded-lg file:border-0 file:bg-emerald-500 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-black"
          />
          <button
            type="submit"
            disabled={uploading}
            className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-black hover:bg-emerald-400 disabled:opacity-50"
          >
            {uploading ? "מעלה קובץ..." : "פרסם סקיצה למשוב"}
          </button>
        </form>
      )}

      {selectedDemo ? (
        <div className="space-y-5">
          {demos.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {demos.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setSelectedDemo(d);
                    setIsPlaying(false);
                    void loadComments(d.id);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    selectedDemo.id === d.id
                      ? "bg-purple-600 text-white"
                      : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                  }`}
                >
                  {d.title}
                </button>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="font-bold text-white text-base">
                  {selectedDemo.title}
                </h3>
                <p className="text-xs text-purple-300">
                  {selectedDemo.question_prompt}
                </p>
              </div>
              {currentUserId === selectedDemo.user_id && (
                <button
                  onClick={() => void handleDeleteDemo(selectedDemo.id)}
                  className="text-zinc-500 hover:text-red-400 p-1"
                  title="מחק סקיצה"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <audio
              ref={audioRef}
              src={selectedDemo.audio_url}
              onTimeUpdate={() =>
                setCurrentTime(audioRef.current?.currentTime || 0)
              }
              onLoadedMetadata={() =>
                setDuration(audioRef.current?.duration || 0)
              }
              onEnded={() => setIsPlaying(false)}
            />

            <div className="flex items-center gap-3 mt-3">
              <button
                type="button"
                onClick={togglePlay}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-black hover:bg-emerald-400 transition"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5" />
                )}
              </button>

              <div className="flex-1">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={(e) => jumpToSecond(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div
                  className="flex justify-between text-[11px] text-zinc-400 mt-1"
                  dir="ltr"
                >
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleAddComment}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              placeholder="השם שלך"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="sm:w-36 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder={`כתוב הערה על שנייה ${formatTime(currentTime)}...`}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={submittingComment}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 transition"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>הגב ב-{formatTime(currentTime)}</span>
            </button>
          </form>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {comments.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-3">
                עדיין אין הערות על הסקיצה. הפעל את השיר והשאר את ההערה הראשונה!
              </p>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  onClick={() => jumpToSecond(c.timestamp_seconds)}
                  className="flex items-start justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3 hover:border-purple-500/40 cursor-pointer transition"
                >
                  <div>
                    <span className="text-xs font-bold text-white ml-2">
                      {c.author_name}
                    </span>
                    <p className="text-xs text-zinc-300 mt-0.5">
                      {c.comment_text}
                    </p>
                  </div>
                  <span
                    dir="ltr"
                    className="shrink-0 rounded-lg bg-purple-500/20 px-2 py-1 text-[11px] font-mono font-bold text-purple-300"
                  >
                    {formatTime(c.timestamp_seconds)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <p className="text-xs text-zinc-400">
          עדיין לא הועלו סקיצות. לחץ על &quot;העלה סקיצה חדשה&quot; כדי לשתף
          גרסת ניסיון עם המאזינים!
        </p>
      )}
    </section>
  );
}
