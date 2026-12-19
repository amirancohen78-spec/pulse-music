"use client";

import { useEffect, useState } from "react";
import { Music, ExternalLink, Bell, CheckCircle2 } from "lucide-react";
import HookPlayer from "./HookPlayer";
import { OUTBOUND_PLATFORMS, TrackEventType } from "@/lib/platforms";

export interface ArtistData {
  id: string;
  artist_slug: string;
  artist_name: string;
  cover_url: string | null;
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

interface ArtistHubProps {
  artist: ArtistData;
  campaignCode?: string;
}

export default function ArtistHub({ artist, campaignCode }: ArtistHubProps) {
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
    <main className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white flex flex-col items-center px-4 py-10">
      <div className="w-full max-w-md flex flex-col items-center text-center space-y-6">
        {/* עטיפת השיר / תמונת אמן */}
        <div className="relative w-44 h-44 rounded-3xl overflow-hidden shadow-2xl border border-zinc-800 bg-zinc-900 flex items-center justify-center">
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
            <Music className="w-16 h-16 text-emerald-400" />
          )}
        </div>

        {/* שם האמן וסטטוס */}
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

        {/* נגן Hook קצר */}
        {artist.hook_preview_url && (
          <HookPlayer
            audioUrl={artist.hook_preview_url}
            onPlayTrack={() => trackEvent("play_hook")}
          />
        )}

        {/* מצב LIVE: כפתורי האזנה לכל המדיות שהאמן הגדיר */}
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
          /* מצב PRE-SAVE */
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

        {/* טופס איסוף קהל (Fan Capture) */}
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
      </div>
    </main>
  );
}
