"use client";
import { TourDates } from "./TourDates";
import { TrackGallery } from "./TrackGallery";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { ArtistThemeConfig } from "@/lib/themes";
import { ArtistMarketingData } from "./ArtistMarketingTabs";
import HookPlayer from "./HookPlayer";
import { PreSaveCampaign } from "./PreSaveCampaign";
import { LyricsStoryCard } from "./LyricsStoryCard";
import { ArtistEPK } from "./ArtistEPK";
import { FanWall } from "./FanWall";
import { FanLeaderboard } from "./FanLeaderboard";
import { WhatsAppQuickButton } from "./WhatsAppQuickButton";
import { AppInstallPrompt } from "./AppInstallPrompt";
import { ListenerLanding } from "./ListenerLanding";
import {
  Music,
  Calendar,
  Quote,
  HeartHandshake,
  FileText,
  LayoutDashboard,
  Sparkles,
} from "lucide-react";

type PublicCategory = "music" | "tour" | "lyrics" | "community" | "epk";

interface ArtistPublicExperienceProps {
  artistRecord: ArtistMarketingData & {
    artist_slug: string;
    user_id?: string | null;
    youtube_url?: string | null;
    hook_preview_url?: string | null;
    tour_shows?: React.ComponentProps<typeof TourDates>["shows"] | null;
  };

  artistName: string;
  artistBio: string;
  coverUrl: string | null;
  socials: Record<string, string>;
  theme: ArtistThemeConfig;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  campaign: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  variants: any[];
  rawSource: string | null;
  refBy: string | null;
}

export const ArtistPublicExperience: React.FC<ArtistPublicExperienceProps> = ({
  artistRecord,
  artistName,
  artistBio,
  coverUrl,
  socials,
  theme,
  campaign,
  variants,
  rawSource,
  refBy,
}) => {
  const [activeCategory, setActiveCategory] = useState<PublicCategory>("music");
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        if (!artistRecord.user_id || data.user.id === artistRecord.user_id) {
          setIsOwner(true);
        }
      }
    });
  }, [artistRecord.user_id]);

  const trackEvent = (eventName: string, metadata?: Record<string, string>) => {
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        artist_id: artistRecord.id,
        event_type: "view",
        sub_event: eventName,
        ...metadata,
      }),
      keepalive: true,
    }).catch(() => {});
  };

  const categories: {
    key: PublicCategory;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { key: "music", label: "השקה והאזנה", icon: <Music className="w-4 h-4" /> },
    { key: "tour", label: "הופעות", icon: <Calendar className="w-4 h-4" /> },
    {
      key: "lyrics",
      label: "מילים וסטורי",
      icon: <Quote className="w-4 h-4" />,
    },
    {
      key: "community",
      label: "קהילה ושגרירים",
      icon: <HeartHandshake className="w-4 h-4" />,
    },
    {
      key: "epk",
      label: "יח״צ ורדיו (EPK)",
      icon: <FileText className="w-4 h-4" />,
    },
  ];

  const defaultCover = coverUrl || "https://unsplash.com";
  return (
    <div
      dir="rtl"
      style={{ background: theme.radialCss }}
      className="min-h-screen text-white pb-28"
    >
      {/* סרגל ניהול מהיר לאמן/אדמין מחובר */}
      {isOwner && (
        <div className="bg-zinc-950/90 border-b border-zinc-800 px-4 py-2.5 sticky top-0 z-40 backdrop-blur-md">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>מצב תצוגת אמן מחובר</span>
            </span>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold transition"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>חזרה לדשבורד וניהול</span>
            </Link>
          </div>
        </div>
      )}

      {/* כותרת אמן ותמונת פרופיל */}
      <section className="mx-auto max-w-2xl space-y-4 px-6 pt-10 pb-6 text-center">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={artistName}
            className={`mx-auto h-24 w-24 rounded-3xl object-cover shadow-2xl ring-2 ${theme.ringColor}`}
          />
        ) : (
          <div
            style={{ backgroundColor: theme.hex }}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl text-2xl font-extrabold text-zinc-950 shadow-lg"
          >
            {artistName.slice(0, 2).toUpperCase()}
          </div>
        )}

        <h1 className="text-3xl font-extrabold tracking-tight">{artistName}</h1>

        {artistBio && (
          <p className="mx-auto max-w-md text-sm text-zinc-300 leading-relaxed">
            {artistBio}
          </p>
        )}

        {/* קישורים מהירים לרשתות */}
        <div className="flex flex-wrap justify-center gap-2 pt-2 text-xs">
          {(artistRecord.spotify_url || socials.spotify) && (
            <a
              href={artistRecord.spotify_url || socials.spotify}
              target="_blank"
              rel="noreferrer"
              style={{ backgroundColor: theme.hex }}
              className="rounded-full px-4 py-1.5 font-bold text-zinc-950 shadow transition hover:opacity-90"
            >
              Spotify
            </a>
          )}
          {(artistRecord.apple_music_url || socials.apple) && (
            <a
              href={artistRecord.apple_music_url || socials.apple}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3.5 py-1.5 font-medium text-white hover:border-zinc-500"
            >
              Apple Music
            </a>
          )}
          {(artistRecord.youtube_url || socials.youtube) && (
            <a
              href={artistRecord.youtube_url || socials.youtube}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3.5 py-1.5 font-medium text-white hover:border-zinc-500"
            >
              YouTube
            </a>
          )}
          {socials.instagram && (
            <a
              href={socials.instagram}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3.5 py-1.5 font-medium text-white hover:border-zinc-500"
            >
              Instagram
            </a>
          )}
          {socials.tiktok && (
            <a
              href={socials.tiktok}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3.5 py-1.5 font-medium text-white hover:border-zinc-500"
            >
              TikTok
            </a>
          )}
        </div>
      </section>

      {/* פריסת תפריט צד + תוכן לפי קטגוריה */}
      <div className="max-w-5xl mx-auto px-4 flex flex-col lg:flex-row gap-6 items-start">
        <aside className="w-full lg:w-60 shrink-0">
          <div className="flex lg:hidden gap-2 overflow-x-auto pb-2 no-scrollbar">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setActiveCategory(cat.key)}
                  style={isActive ? { backgroundColor: theme.hex } : undefined}
                  className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition cursor-pointer border ${
                    isActive
                      ? "text-zinc-950 border-transparent shadow-lg"
                      : "bg-zinc-900/90 text-zinc-300 border-zinc-800 hover:bg-zinc-800"
                  }`}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <nav className="hidden lg:flex flex-col gap-2 p-3 rounded-3xl bg-zinc-900/85 backdrop-blur-md border border-zinc-800 sticky top-16 shadow-xl">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setActiveCategory(cat.key)}
                  style={
                    isActive
                      ? {
                          borderColor: `${theme.hex}66`,
                          backgroundColor: `${theme.hex}18`,
                        }
                      : undefined
                  }
                  className={`w-full text-right p-3 rounded-2xl transition cursor-pointer flex items-center gap-3 border ${
                    isActive
                      ? "text-white font-extrabold shadow-md"
                      : "bg-transparent border-transparent text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200 font-semibold"
                  }`}
                >
                  <div
                    style={
                      isActive ? { backgroundColor: theme.hex } : undefined
                    }
                    className={`p-2 rounded-xl shrink-0 ${
                      isActive ? "text-zinc-950" : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {cat.icon}
                  </div>
                  <span className="text-xs">{cat.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>
        <main className="flex-1 w-full min-w-0 space-y-6">
          {/* קטגוריה 1: השקה והאזנה */}
          {activeCategory === "music" && (
            <>
              {artistRecord.hook_preview_url && (
                <div className="max-w-2xl mx-auto">
                  <HookPlayer
                    audioUrl={artistRecord.hook_preview_url}
                    trackTitle={
                      artistRecord.presave_track_title || "האזנת הצצה • Hook"
                    }
                    accentColor={theme.hex}
                  />
                </div>
              )}
              <TrackGallery
                artistId={artistRecord.id}
                artistSlug={artistRecord.artist_slug}
                defaultCoverUrl={defaultCover}
                accentHex={theme.hex}
              />

              <PreSaveCampaign
                artistName={artistName}
                trackTitle={artistRecord.presave_track_title || "הסינגל החדש"}
                coverUrl={defaultCover}
                releaseDate={
                  artistRecord.presave_release_date || "2027-01-15T20:00:00"
                }
                spotifyPreSaveUrl={
                  artistRecord.spotify_url || "https://spotify.com"
                }
                appleMusicPreSaveUrl={
                  artistRecord.apple_music_url || "https://apple.com"
                }
                onTrackEvent={trackEvent}
                onFanSubscribe={async (contact, type) => {
                  trackEvent("fan_subscribe", {
                    fan_contact: contact,
                    contact_type: type,
                  });
                }}
              />

              {campaign && variants && variants.length > 0 && (
                <ListenerLanding
                  campaign={campaign}
                  variants={variants}
                  rawSource={rawSource}
                  refBy={refBy}
                />
              )}
            </>
          )}

          {/* קטגוריה 2: הופעות */}
          {activeCategory === "tour" && (
            <TourDates
              artistName={artistName}
              shows={artistRecord.tour_shows || []}
              onTrackEvent={trackEvent}
            />
          )}

          {/* קטגוריה 3: מילים וסטורי */}
          {activeCategory === "lyrics" && (
            <LyricsStoryCard
              artistName={artistName}
              trackTitle={
                artistRecord.lyrics_track_title ||
                artistRecord.presave_track_title ||
                "הסינגל החדש"
              }
              lyrics={
                artistRecord.lyrics_text ||
                `כל הלילה העיר הזאת לא נרדמת\nואני מחפש את השקט בתוך הרעש\nעוד צעד אחד קדימה אל האור\nהמנגינה הזאת תיקח אותנו רחוק`
              }
              onTrackEvent={trackEvent}
            />
          )}

          {/* קטגוריה 4: קהילה ושגרירים */}
          {activeCategory === "community" && (
            <>
              <FanWall
                artistId={artistRecord.id}
                artistName={artistName}
                accentHex={theme.hex}
                isAdminMode={false}
              />
              <FanLeaderboard
                artistId={artistRecord.id}
                artistName={artistName}
                accentHex={theme.hex}
              />
              <AppInstallPrompt accentHex={theme.hex} />
            </>
          )}

          {/* קטגוריה 5: תיק עיתונות דיגיטלי (EPK) */}
          {activeCategory === "epk" && (
            <ArtistEPK
              artistName={artistName}
              genre={artistRecord.epk_genre || "פופ ישראלי"}
              location={artistRecord.epk_location || "ישראל"}
              shortBio={
                artistBio ||
                `${artistName} הוא יוצר וזמר המשלב הפקות עדכניות עם כתיבה אישית ונוגעת.`
              }
              highlights={
                artistRecord.epk_highlights &&
                artistRecord.epk_highlights.length > 0
                  ? artistRecord.epk_highlights
                  : ["מוזיקה מקורית", "זמין להופעות וראיונות רדיו"]
              }
              pressPhotos={
                artistRecord.epk_photos && artistRecord.epk_photos.length > 0
                  ? artistRecord.epk_photos
                  : [{ id: "cover", url: defaultCover, caption: "תמונת פרומו" }]
              }
              singleTitle={artistRecord.presave_track_title || undefined}
              singleAudioUrl={artistRecord.hook_preview_url || undefined}
              bookingEmail={artistRecord.booking_email || undefined}
              bookingPhone={artistRecord.booking_phone || undefined}
              onTrackEvent={trackEvent}
            />
          )}
        </main>
      </div>

      {/* כפתור וואטסאפ צף למעריצים */}
      {(artistRecord.whatsapp_phone || artistRecord.whatsapp_community_url) && (
        <WhatsAppQuickButton
          artistName={artistName}
          phoneNumber={artistRecord.whatsapp_phone || undefined}
          communityInviteUrl={artistRecord.whatsapp_community_url || undefined}
          floating={true}
          onTrackEvent={trackEvent}
        />
      )}
    </div>
  );
};
