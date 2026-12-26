"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Music, Heart, Play, Sparkles, ArrowUpLeft } from "lucide-react";

export interface GalleryTrack {
  id: string;
  title: string;
  audio_url: string;
  cover_url?: string | null;
  lyricist?: string | null;
  composer?: string | null;
  likes_count?: number | null;
  instruments?: string[] | null;
}

interface TrackGalleryProps {
  artistId: string;
  artistSlug: string;
  defaultCoverUrl: string;
  accentHex?: string;
}

export const TrackGallery: React.FC<TrackGalleryProps> = ({
  artistId,
  artistSlug,
  defaultCoverUrl,
  accentHex = "#10b981",
}) => {
  const [tracks, setTracks] = useState<GalleryTrack[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase
      .from("artist_tracks")
      .select(
        "id, title, audio_url, cover_url, lyricist, composer, likes_count, instruments",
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

  if (loading) {
    return (
      <div className="text-center py-6 text-xs text-zinc-400">
        טוען גלריית שירים...
      </div>
    );
  }

  if (tracks.length === 0) return null;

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
          tracks.length > 1 ? "sm:grid-cols-2" : ""
        }`}
      >
        {tracks.map((track) => {
          const cover =
            track.cover_url || defaultCoverUrl || "https://unsplash.com";

          return (
            <Link
              key={track.id}
              href={`/${artistSlug}/track/${track.id}`}
              className="group rounded-3xl bg-zinc-900/90 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-600 overflow-hidden shadow-xl transition flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-950">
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
                </div>

                <div className="p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-white group-hover:text-emerald-300 transition line-clamp-1">
                      {track.title}
                    </h3>
                    <ArrowUpLeft className="w-4 h-4 text-zinc-500 group-hover:text-white shrink-0 mt-1" />
                  </div>

                  {(track.lyricist || track.composer) && (
                    <p className="text-xs text-zinc-400 line-clamp-1">
                      {track.lyricist ? `מילים: ${track.lyricist}` : ""}
                      {track.lyricist && track.composer ? " • " : ""}
                      {track.composer ? `לחן: ${track.composer}` : ""}
                    </p>
                  )}

                  {track.instruments && track.instruments.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {track.instruments.slice(0, 3).map((inst, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-zinc-400"
                        >
                          {inst}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-4 py-2.5 bg-zinc-950/70 border-t border-zinc-800/80 flex items-center justify-between text-[11px] font-bold text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5" style={{ color: accentHex }} />
                  <span>כניסה לעמוד השיר המלא</span>
                </span>
                <span style={{ color: accentHex }}>
                  מילים • אקורדים • תגובות
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
