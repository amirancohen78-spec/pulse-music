"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { getArtistTheme } from "@/lib/themes";
import {
  ArrowRight,
  Heart,
  Music,
  Newspaper,
  Users,
  Guitar,
  MessageCircle,
  Send,
  Loader2,
  FileText,
} from "lucide-react";

interface FullTrack {
  id: string;
  artist_id: string;
  title: string;
  audio_url: string;
  cover_url?: string | null;
  story_and_press?: string | null;
  lyricist?: string | null;
  composer?: string | null;
  arranger?: string | null;
  instruments?: string[] | null;
  lyrics?: string | null;
  chords?: string | null;
  spotify_url?: string | null;
  youtube_url?: string | null;
  apple_music_url?: string | null;
  likes_count?: number | null;
}

interface TrackComment {
  id: string;
  author_name: string;
  comment_text: string;
  created_at: string;
}

export default function TrackDetailsPage() {
  const params = useParams();
  const artistSlug = decodeURIComponent(String(params.artist_slug || ""));
  const trackId = String(params.track_id || "");

  const [track, setTrack] = useState<FullTrack | null>(null);
  const [artistName, setArtistName] = useState(artistSlug);
  const [artistCover, setArtistCover] = useState<string | null>(null);
  const [themeColor, setThemeColor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [textTab, setTextTab] = useState<"lyrics" | "chords">("lyrics");

  const [comments, setComments] = useState<TrackComment[]>([]);
  const [authorName, setAuthorName] = useState("");
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadPage() {
      const [
        { data: trackData },
        { data: artistData },
        { data: commentsData },
      ] = await Promise.all([
        supabase
          .from("artist_tracks")
          .select("*")
          .eq("id", trackId)
          .maybeSingle(),
        supabase
          .from("artists")
          .select("artist_name, cover_url, theme_color")
          .ilike("artist_slug", artistSlug)
          .maybeSingle(),
        supabase
          .from("track_comments")
          .select("*")
          .eq("track_id", trackId)
          .order("created_at", { ascending: false }),
      ]);

      if (!active) return;

      if (trackData) {
        const typed = trackData as FullTrack;
        setTrack(typed);
        setLikes(typed.likes_count || 0);
      }
      if (artistData) {
        setArtistName(artistData.artist_name || artistSlug);
        setArtistCover(artistData.cover_url || null);
        setThemeColor(artistData.theme_color || null);
      }
      setComments((commentsData as TrackComment[]) || []);
      setLoading(false);
    }

    if (trackId) loadPage();
    return () => {
      active = false;
    };
  }, [artistSlug, trackId]);

  const handleLike = async () => {
    if (liked || !track) return;
    setLiked(true);
    setLikes((prev) => prev + 1);
    const { data } = await supabase.rpc("increment_track_likes", {
      row_id: track.id,
    });
    if (typeof data === "number") setLikes(data);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !commentText.trim() || !track) return;
    setSendingComment(true);

    const { data, error } = await supabase
      .from("track_comments")
      .insert({
        track_id: track.id,
        author_name: authorName.trim().slice(0, 40),
        comment_text: commentText.trim().slice(0, 300),
      })
      .select()
      .single();

    setSendingComment(false);
    if (!error && data) {
      setComments((prev) => [data as TrackComment, ...prev]);
      setAuthorName("");
      setCommentText("");
    }
  };
  const theme = getArtistTheme(themeColor);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (!track) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-4 p-6 text-center"
      >
        <p className="text-zinc-400">השיר המבוקש לא נמצא.</p>
        <Link
          href={`/${artistSlug}`}
          className="px-4 py-2 rounded-xl bg-zinc-800 text-xs font-bold text-white"
        >
          חזרה לעמוד האמן
        </Link>
      </div>
    );
  }

  const cover = track.cover_url || artistCover || "https://unsplash.com";

  return (
    <div
      dir="rtl"
      style={{ background: theme.radialCss }}
      className="min-h-screen text-white pb-28"
    >
      {/* סרגל ניווט עליון חזרה לעמוד האמן */}
      <header className="bg-zinc-950/85 border-b border-zinc-800 px-4 py-3 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link
            href={`/${artistSlug}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white transition"
          >
            <ArrowRight className="w-4 h-4" />
            <span>חזרה לגלריית השירים של {artistName}</span>
          </Link>
          <span className="text-xs font-extrabold" style={{ color: theme.hex }}>
            {artistName}
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-8 space-y-6">
        {/* כרטיס ראשי: עטיפה, נגן, קישורים וכפתור לב */}
        <section className="rounded-3xl bg-zinc-900/90 border border-zinc-800 p-6 shadow-2xl space-y-5">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cover}
              alt={track.title}
              className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl object-cover shadow-2xl border border-zinc-700 shrink-0"
            />

            <div className="flex-1 text-center sm:text-right space-y-3 w-full">
              <span
                style={{
                  backgroundColor: `${theme.hex}20`,
                  color: theme.hex,
                  borderColor: `${theme.hex}45`,
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border"
              >
                <Music className="w-3.5 h-3.5" />
                <span>{artistName}</span>
              </span>

              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                {track.title}
              </h1>

              {/* קישורי סטרימינג + כפתור לב */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleLike}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold border transition cursor-pointer ${
                    liked
                      ? "bg-rose-500 text-white border-rose-400 scale-105"
                      : "bg-zinc-950 hover:bg-zinc-800 text-rose-400 border-rose-500/40"
                  }`}
                >
                  <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
                  <span>{liked ? "אהבת!" : "אהבתי"}</span>
                  <span className="tabular-nums">({likes})</span>
                </button>

                {track.spotify_url && (
                  <a
                    href={track.spotify_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-full bg-[#1DB954] text-zinc-950 font-bold text-xs"
                  >
                    Spotify
                  </a>
                )}
                {track.youtube_url && (
                  <a
                    href={track.youtube_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-full bg-red-500/20 border border-red-500/40 text-red-300 font-bold text-xs"
                  >
                    YouTube
                  </a>
                )}
                {track.apple_music_url && (
                  <a
                    href={track.apple_music_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-full bg-zinc-800 text-white font-bold text-xs"
                  >
                    Apple Music
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* נגן האזנה מלא */}
          <div className="pt-2">
            <audio
              controls
              src={track.audio_url}
              className="w-full h-11 rounded-xl"
            />
          </div>
        </section>

        {/* הסיפור מאחורי השיר וקטע מהעיתונות */}
        {track.story_and_press && (
          <section className="rounded-3xl bg-zinc-900/90 border border-zinc-800 p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-amber-300">
              <Newspaper className="w-4 h-4" />
              <h2>הסיפור מאחורי השיר וקטע מהעיתונות</h2>
            </div>
            <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-line bg-zinc-950/70 p-4 rounded-2xl border border-zinc-800/80">
              {track.story_and_press}
            </p>
          </section>
        )}
        {/* קרדיטים וכלי נגינה */}
        {(track.lyricist ||
          track.composer ||
          track.arranger ||
          (track.instruments && track.instruments.length > 0)) && (
          <section className="rounded-3xl bg-zinc-900/90 border border-zinc-800 p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-400">
              <Users className="w-4 h-4" />
              <h2>קרדיטים ונגנים</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {track.lyricist && (
                <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800">
                  <span className="text-zinc-500 block mb-0.5">מילים</span>
                  <strong className="text-white text-sm">
                    {track.lyricist}
                  </strong>
                </div>
              )}
              {track.composer && (
                <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800">
                  <span className="text-zinc-500 block mb-0.5">לחן</span>
                  <strong className="text-white text-sm">
                    {track.composer}
                  </strong>
                </div>
              )}
              {track.arranger && (
                <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800">
                  <span className="text-zinc-500 block mb-0.5">
                    עיבוד והפקה
                  </span>
                  <strong className="text-white text-sm">
                    {track.arranger}
                  </strong>
                </div>
              )}
            </div>

            {track.instruments && track.instruments.length > 0 && (
              <div className="pt-1 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-400">
                  <Guitar className="w-3.5 h-3.5 text-purple-400" />
                  <span>כלים שהשתתפו בהקלטה:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {track.instruments.map((inst, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-200 text-xs font-semibold"
                    >
                      {inst}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* מילות השיר ואקורדים */}
        {(track.lyrics || track.chords) && (
          <section className="rounded-3xl bg-zinc-900/90 border border-zinc-800 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-sky-400">
                <FileText className="w-4 h-4" />
                <h2>מילות השיר ואקורדים לנגנים</h2>
              </div>

              {track.lyrics && track.chords && (
                <div className="flex gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setTextTab("lyrics")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      textTab === "lyrics"
                        ? "bg-sky-500 text-zinc-950"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    מילים
                  </button>
                  <button
                    type="button"
                    onClick={() => setTextTab("chords")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      textTab === "chords"
                        ? "bg-sky-500 text-zinc-950"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    אקורדים
                  </button>
                </div>
              )}
            </div>

            {textTab === "lyrics" && track.lyrics ? (
              <pre className="whitespace-pre-wrap font-sans text-sm text-zinc-200 leading-relaxed bg-zinc-950/70 p-4 rounded-2xl border border-zinc-800/80">
                {track.lyrics}
              </pre>
            ) : track.chords ? (
              <pre
                dir="ltr"
                className="whitespace-pre-wrap font-mono text-sm text-sky-200 leading-relaxed bg-zinc-950/70 p-4 rounded-2xl border border-zinc-800/80 text-left"
              >
                {track.chords}
              </pre>
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-sm text-zinc-200 leading-relaxed bg-zinc-950/70 p-4 rounded-2xl border border-zinc-800/80">
                {track.lyrics}
              </pre>
            )}
          </section>
        )}

        {/* תגובות מעריצים ואורחים */}
        <section className="rounded-3xl bg-zinc-900/90 border border-zinc-800 p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <MessageCircle className="w-4 h-4" style={{ color: theme.hex }} />
            <h2>תגובות על השיר ({comments.length})</h2>
          </div>

          <form
            onSubmit={handleAddComment}
            className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                maxLength={40}
                placeholder="השם שלך..."
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
              <input
                type="text"
                required
                maxLength={300}
                placeholder="מה חשבת על השיר? כתוב תגובה לאמן..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={sendingComment}
                style={{ backgroundColor: theme.hex }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-zinc-950 font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sendingComment ? "שולח..." : "פרסם תגובה"}</span>
              </button>
            </div>
          </form>

          {comments.length === 0 ? (
            <p className="text-xs text-zinc-400 text-center py-4">
              תהיו הראשונים להגיב על השיר! 🎶
            </p>
          ) : (
            <div className="space-y-2.5">
              {comments.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800/80 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold" style={{ color: theme.hex }}>
                      {c.author_name}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {new Date(c.created_at).toLocaleDateString("he-IL")}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-200 leading-relaxed">
                    {c.comment_text}
                  </p>
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              const shareText =
                'האזינו לשיר "' +
                track.title +
                '" של ' +
                artistName +
                " (כולל מילים ואקורדים):\n" +
                window.location.href;
              const whatsappUrl =
                "https://whatsapp.com" + encodeURIComponent(shareText);
              window.open(whatsappUrl, "_blank");
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#25D366] text-xs font-extrabold cursor-pointer transition"
          >
            <span>שתף בוואטסאפ</span>
          </button>
        </section>
      </main>
    </div>
  );
}
