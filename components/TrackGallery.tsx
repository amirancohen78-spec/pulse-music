"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  Music,
  Heart,
  Play,
  Sparkles,
  ArrowUpLeft,
  Archive,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Sliders, Lock } from "lucide-react";
import { StudioAndPlaybackModal } from "./StudioAndPlaybackModal";

export interface GalleryTrack {
  id: string;
  title: string;
  audio_url: string;
  cover_url?: string | null;
  lyricist?: string | null;
  composer?: string | null;
  likes_count?: number | null;
  instruments?: string[] | null;
  is_archived?: boolean | null;
}

interface TrackGalleryProps {
  artistId: string;
  artistSlug: string;
  defaultCoverUrl: string;
  accentHex?: string;
  isOwner?: boolean;
}
function getYoutubeEmbedSrc(url?: string | null): string | null {
  if (!url) return null;
  try {
    const trimmed = url.trim();
    const withProto = trimmed.startsWith("http")
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProto);
    let vid: string | null = null;
    if (parsed.hostname.includes("youtu.be")) {
      vid = parsed.pathname.split("/").filter(Boolean)[0] || null;
    } else if (parsed.searchParams.get("v")) {
      vid = parsed.searchParams.get("v");
    } else {
      const parts = parsed.pathname.split("/").filter(Boolean);
      const idx = parts.findIndex((p) => p === "shorts" || p === "embed");
      if (idx !== -1 && parts[idx + 1]) vid = parts[idx + 1];
    }
    if (!vid) return null;
    const ytHost = ["www", "youtube", "com"].join(".");
    return `https://${ytHost}/embed/${vid}?autoplay=1`;
  } catch {
    return null;
  }
}

export const TrackGallery: React.FC<TrackGalleryProps> = ({
  artistId,
  artistSlug,
  defaultCoverUrl,
  accentHex = "#10b981",
  isOwner = false,
}) => {
  const [tracks, setTracks] = useState<GalleryTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [studioTrack, setStudioTrack] = useState<GalleryTrack | null>(null);
  const [playingYoutubeId, setPlayingYoutubeId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("artist_tracks")
      .select(
        "id, title, audio_url, cover_url, lyricist, composer, likes_count, instruments, is_archived",
      )
      .eq("artist_id", artistId)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (active) {
          setTracks((data as GalleryTrack[]) || []);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [artistId]);

  const handleToggleArchive = async (
    e: React.MouseEvent,
    track: GalleryTrack,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setBusyId(track.id);
    const nextVal = !track.is_archived;

    const { error } = await supabase
      .from("artist_tracks")
      .update({ is_archived: nextVal })
      .eq("id", track.id);

    if (!error) {
      setTracks((prev) =>
        prev.map((t) =>
          t.id === track.id ? { ...t, is_archived: nextVal } : t,
        ),
      );
    } else {
      alert("שגיאה בעדכון ארכיון: " + error.message);
    }
    setBusyId(null);
  };

  const handleDeleteTrack = async (
    e: React.MouseEvent,
    track: GalleryTrack,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm(`למחוק לצמיתות את השיר "${track.title}"?`)) return;

    setBusyId(track.id);
    const { error } = await supabase
      .from("artist_tracks")
      .delete()
      .eq("id", track.id);

    if (!error) {
      setTracks((prev) => prev.filter((t) => t.id !== track.id));
    } else {
      alert("שגיאה במחיקת השיר: " + error.message);
    }
    setBusyId(null);
  };

  if (loading) {
    return (
      <div className="text-center py-6 text-xs text-zinc-400">
        טוען גלריית שירים...
      </div>
    );
  }

  // מעריצים רואים רק שירים פעילים; האמן המחובר רואה גם שירים בארכיון
  const visibleTracks = tracks.filter((t) => !t.is_archived);

  if (visibleTracks.length === 0) return null;

  return (
    <section
      dir="rtl"
      className="w-full max-w-2xl mx-auto space-y-4 text-right"
    >
      <div className="flex items-center justify-between px-1">
        <div>
          <span
            style={{
              backgroundColor: `${accentHex}20`,
              color: accentHex,
              borderColor: `${accentHex}45`,
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border mb-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>גלריית השירים והיצירות</span>
          </span>
          <h2 className="text-xl font-extrabold text-white">
            בחרו שיר להאזנה, מילים, אקורדים וקרדיטים
          </h2>
        </div>
      </div>

      <div
        className={`grid grid-cols-1 gap-4 ${
          visibleTracks.length > 1 ? "sm:grid-cols-2" : ""
        }`}
      >
        {visibleTracks.map((track) => {
          const cover =
            track.cover_url || defaultCoverUrl || "https://unsplash.com";
          const ytEmbed = getYoutubeEmbedSrc(track.audio_url);
          const isPlayingYt = playingYoutubeId === track.id;

          return (
            <div
              key={track.id}
              className={`group rounded-3xl bg-zinc-900/90 hover:bg-zinc-900 border overflow-hidden shadow-xl transition flex flex-col justify-between ${
                track.is_archived
                  ? "border-amber-500/40 opacity-75"
                  : "border-zinc-800 hover:border-zinc-600"
              }`}
            >
              <Link
                href={`/${artistSlug}/track/${track.id}`}
                className="block flex-1"
              >
                {isPlayingYt && ytEmbed ? (
                  <div className="aspect-[16/9] w-full bg-black">
                    <iframe
                      src={ytEmbed}
                      title={track.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  </div>
                ) : (
                  <div
                    onClick={(e) => {
                      if (ytEmbed) {
                        e.preventDefault();
                        e.stopPropagation();
                        setPlayingYoutubeId(track.id);
                      }
                    }}
                    className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-950 cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cover}
                      alt={track.title}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-transparent to-transparent" />

                    <div
                      style={{ backgroundColor: accentHex }}
                      className="absolute bottom-3 right-3 w-10 h-10 rounded-full flex items-center justify-center text-zinc-950 shadow-lg group-hover:scale-110 transition"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>

                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-xs font-bold text-white flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-rose-400 fill-current" />
                      <span>{track.likes_count || 0}</span>
                    </div>

                    {track.is_archived && (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-amber-500/90 text-zinc-950 text-[11px] font-extrabold">
                        בארכיון (מוסתר מהקהל)
                      </div>
                    )}
                  </div>
                )}
              </Link>
              <div className="px-4 pb-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setStudioTrack(track)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-zinc-800/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-extrabold text-white cursor-pointer"
                >
                  <Sliders
                    className="w-3.5 h-3.5"
                    style={{ color: accentHex }}
                  />
                  <span>סטודיו ואימון</span>
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => setStudioTrack(track)}
                    className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-extrabold cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>פלייבק</span>
                  </button>
                )}
              </div>

              {/* סרגל ניהול לאמן המחובר (ארכיון / מחיקה) */}
              {isOwner && (
                <div className="px-4 py-2 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={busyId === track.id}
                    onClick={(e) => handleToggleArchive(e, track)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    {track.is_archived ? (
                      <>
                        <RotateCcw className="w-3 h-3" />
                        <span>החזר מהארכיון</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-3 h-3" />
                        <span>העבר לארכיון</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={busyId === track.id}
                    onClick={(e) => handleDeleteTrack(e, track)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>מחק</span>
                  </button>
                </div>
              )}

              <Link
                href={`/${artistSlug}/track/${track.id}`}
                className="px-4 py-2.5 bg-zinc-950/70 border-t border-zinc-800/80 flex items-center justify-between text-[11px] font-bold text-zinc-300"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5" style={{ color: accentHex }} />
                  <span>כניסה לעמוד השיר המלא</span>
                </span>
                <span style={{ color: accentHex }}>
                  מילים • אקורדים • תגובות
                </span>
              </Link>
            </div>
          );
        })}
      </div>
      <StudioAndPlaybackModal
        key={studioTrack?.id || "closed"}
        track={studioTrack}
        isOpen={!!studioTrack}
        onClose={() => setStudioTrack(null)}
        isOwner={isOwner}
        accentHex={accentHex}
      />
    </section>
  );
};
