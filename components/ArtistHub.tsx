"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Music,
  ExternalLink,
  Bell,
  CheckCircle2,
  Sparkles,
  Headphones,
  Download,
} from "lucide-react";
import HookPlayer from "./HookPlayer";
import AiStudioAnalyzer from "./AiStudioAnalyzer";
import { OUTBOUND_PLATFORMS, TrackEventType } from "@/lib/platforms";
import ShareButtons from "./ShareButtons";
import FanInteractions from "./FanInteractions";
import DistributionGuides from "./DistributionGuides";

export interface ArtistData {
  id: string;
  artist_slug: string;
  artist_name: string;
  cover_url: string | null;
  banner_url?: string | null;
  spotify_url: string | null;
  apple_music_url: string | null;
  youtube_url: string | null;
  youtube_music_url: string | null;
  deezer_url: string | null;
  soundcloud_url: string | null;
  tiktok_sound_url: string | null;
  hook_preview_url: string | null;
  release_mode: "pre_save" | "live";
}

interface FinishedTrack {
  id: string;
  title: string;
  audio_url: string;
}

interface ArtistHubProps {
  artist: ArtistData;
  campaignCode?: string;
}

export default function ArtistHub({ artist, campaignCode }: ArtistHubProps) {
  const [activeTab, setActiveTab] = useState<"fan" | "creator">("fan");
  const [isOwner, setIsOwner] = useState(false);
  const [finishedTracks, setFinishedTracks] = useState<FinishedTrack[]>([]);
  const [fanContact, setFanContact] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [submittingFan, setSubmittingFan] = useState(false);

  const trackEvent = (
    eventType: TrackEventType,
    extraData?: Record<string, string>,
  ) => {
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: campaignCode || null,
        artist_id: artist.id,
        event_type: eventType,
        ...extraData,
      }),
      keepalive: true,
    }).catch(() => {});
  };

  useEffect(() => {
    trackEvent("view");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignCode, artist.id]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setIsOwner(Boolean(data.session));
    });
    supabase
      .from("artist_tracks")
      .select("id, title, audio_url")
      .eq("artist_id", artist.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (active) setFinishedTracks((data as FinishedTrack[]) || []);
      });
    return () => {
      active = false;
    };
  }, [artist.id]);

  const handleFanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fanContact.trim() || submittingFan) return;
    setSubmittingFan(true);

    trackEvent("fan_subscribe", { fan_contact: fanContact.trim() });

    setSubscribed(true);
    setFanContact("");
    setSubmittingFan(false);
  };

  const activePlatforms = OUTBOUND_PLATFORMS.filter((platform) =>
    Boolean(artist[platform.key as keyof ArtistData]),
  );
  return (
    <main
      className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white flex flex-col items-center px-4 py-8"
      dir="rtl"
    >
      <div className="w-full max-w-md mb-8 p-1 rounded-2xl bg-zinc-900 border border-zinc-800 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTab("fan")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === "fan"
              ? "bg-emerald-500 text-zinc-950 shadow-md"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <Headphones className="w-4 h-4" />
          <span>האזנה ומעריצים</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("creator")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === "creator"
              ? "bg-gradient-to-l from-purple-600 to-pink-600 text-white shadow-md"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>אזור יוצרים AI</span>
        </button>
      </div>
      {activeTab === "creator" ? (
        <div className="w-full max-w-4xl space-y-6">
          <AiStudioAnalyzer
            artistId={artist.id}
            artistName={artist.artist_name}
            artistSlug={artist.artist_slug}
            isPublicPreview={true}
          />
          <DistributionGuides />
        </div>
      ) : (
        <div className="w-full max-w-md flex flex-col items-center text-center space-y-6">
          <div className="relative w-full flex flex-col items-center">
            <div className="relative w-full h-48 rounded-3xl overflow-hidden border border-zinc-800/80 bg-zinc-900 shadow-xl">
              {artist.banner_url || artist.cover_url ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={artist.banner_url || artist.cover_url || ""}
                    alt="Artist Backdrop"
                    className={`w-full h-full object-cover ${
                      artist.banner_url
                        ? "opacity-85"
                        : "blur-md scale-110 opacity-60"
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/30 to-transparent" />
                </>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-emerald-900/30 via-zinc-900 to-purple-900/30" />
              )}
            </div>

            <div className="relative -mt-20 w-36 h-36 rounded-3xl overflow-hidden shadow-2xl border-4 border-zinc-950 ring-2 ring-emerald-500/40 bg-zinc-900 flex items-center justify-center">
              {artist.cover_url ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={artist.cover_url}
                    alt={artist.artist_name}
                    className="w-full h-full object-cover"
                  />
                </>
              ) : (
                <Music className="w-14 h-14 text-emerald-400" />
              )}
            </div>
          </div>

          <div>
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-2">
              {artist.release_mode === "pre_save"
                ? "בקרוב בחוץ • Pre-Save"
                : "הסינגל החדש באוויר"}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight">
              {artist.artist_name}
            </h1>
          </div>

          {artist.hook_preview_url && (
            <HookPlayer
              audioUrl={artist.hook_preview_url}
              onPlayTrack={() => trackEvent("play_hook")}
            />
          )}

          {artist.release_mode === "live" ? (
            <div className="w-full space-y-3 pt-2">
              {activePlatforms.map((platform) => {
                const url = artist[platform.key as keyof ArtistData] as string;
                return (
                  <a
                    key={platform.id}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent(platform.eventType)}
                    className={`w-full py-4 px-5 rounded-2xl flex items-center justify-between transition shadow-lg ${platform.color}`}
                  >
                    <span>{platform.label}</span>
                    <ExternalLink className="w-5 h-5 opacity-80" />
                  </a>
                );
              })}
            </div>
          ) : (
            <div className="w-full rounded-2xl bg-zinc-900/80 border border-zinc-800 p-5 text-right space-y-3">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <Bell className="w-5 h-5 text-emerald-400" />
                <span>השיר יוצא ממש בקרוב!</span>
              </h2>
              <p className="text-sm text-zinc-400">
                השאירו מייל או ווטסאפ וקבלו קישור אישי ברגע שהשיר עולה לאוויר.
              </p>
            </div>
          )}
          {finishedTracks.length > 0 && (
            <div className="w-full rounded-2xl bg-zinc-900/80 border border-zinc-800 p-4 text-right space-y-3">
              <h2 className="font-bold text-sm text-emerald-400 flex items-center gap-1.5">
                <Music className="w-4 h-4" />
                <span>שירים גמורים להאזנה</span>
              </h2>
              <div className="space-y-3">
                {finishedTracks.map((track) => (
                  <div
                    key={track.id}
                    className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-white truncate">
                        {track.title}
                      </span>
                      {isOwner && (
                        <a
                          href={track.audio_url}
                          download={`${track.title}.mp3`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold inline-flex items-center gap-1 shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>הורדה (אמן)</span>
                        </a>
                      )}
                    </div>
                    <audio
                      controls
                      controlsList="nodownload"
                      src={track.audio_url}
                      className="w-full h-9"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="w-full rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-4">
            {subscribed ? (
              <div className="flex items-center justify-center gap-2 text-emerald-400 text-sm font-medium py-2">
                <CheckCircle2 className="w-5 h-5" />
                <span>נרשמת בהצלחה לעדכונים מהאמן!</span>
              </div>
            ) : (
              <form onSubmit={handleFanSubmit} className="flex gap-2">
                <input
                  type="text"
                  placeholder="מייל או מספר ווטסאפ לעדכונים..."
                  value={fanContact}
                  onChange={(e) => setFanContact(e.target.value)}
                  className="flex-1 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={submittingFan}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm transition cursor-pointer disabled:opacity-50"
                >
                  עדכנו אותי
                </button>
              </form>
            )}
          </div>
          <ShareButtons
            artistName={artist.artist_name}
            artistSlug={artist.artist_slug}
          />
          <FanInteractions artistId={artist.id} isOwner={isOwner} />
        </div>
      )}
    </main>
  );
}
