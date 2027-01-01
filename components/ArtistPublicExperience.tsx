"use client";

import { TourDates } from "./TourDates";
import { TrackGallery } from "./TrackGallery";
import { VipFanPass } from "./VipFanPass";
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
  Archive,
  Trash2,
} from "lucide-react";

type PublicCategory = "music" | "tour" | "lyrics" | "community" | "epk";
function getYoutubeEmbedUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(
      rawUrl.trim().startsWith("http")
        ? rawUrl.trim()
        : `https://${rawUrl.trim()}`,
    );
    let videoId: string | null = null;
    if (parsed.hostname.includes("youtu.be")) {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] || null;
    } else if (parsed.searchParams.get("v")) {
      videoId = parsed.searchParams.get("v");
    } else {
      const parts = parsed.pathname.split("/").filter(Boolean);
      const idx = parts.findIndex((p) => p === "shorts" || p === "embed");
      if (idx !== -1 && parts[idx + 1]) videoId = parts[idx + 1];
    }
    return videoId ? `https://youtube.com{videoId}` : null;
  } catch {
    return null;
  }
}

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
  const [campaignHidden, setCampaignHidden] = useState(
    Boolean(campaign?.is_archived),
  );
  const [campaignBusy, setCampaignBusy] = useState(false);

  const handleArchiveCampaign = async () => {
    if (!campaign?.id) return;
    setCampaignBusy(true);
    const nextVal = !campaignHidden;
    const { error } = await supabase
      .from("campaigns")
      .update({ is_archived: nextVal })
      .eq("id", campaign.id);
    if (!error) setCampaignHidden(nextVal);
    setCampaignBusy(false);
  };

  const handleDeleteCampaign = async () => {
    if (!campaign?.id) return;
    if (!window.confirm("למחוק לצמיתות את קמפיין ההצבעה הזה?")) return;
    setCampaignBusy(true);
    const { error } = await supabase
      .from("campaigns")
      .delete()
      .eq("id", campaign.id);
    if (!error) setCampaignHidden(true);
    setCampaignBusy(false);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (
        data?.user &&
        artistRecord.user_id &&
        data.user.id === artistRecord.user_id
      ) {
        setIsOwner(true);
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
              className="rounded-full border border-[#FF0000] bg-[#FF0000] px-3.5 py-1.5 font-bold text-white hover:bg-[#CC0000] transition"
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
      <div className="max-w-2xl mx-auto px-4 mb-6">
        <nav className="flex flex-wrap justify-center gap-2 p-2 rounded-3xl bg-zinc-900/85 backdrop-blur-md border border-zinc-800 shadow-xl">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                style={isActive ? { backgroundColor: theme.hex } : undefined}
                className={`px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  isActive
                    ? "text-zinc-950 shadow-md scale-[1.02]"
                    : "text-zinc-300 hover:bg-zinc-800/80 hover:text-white"
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <main className="max-w-2xl mx-auto px-4 space-y-6">
        {activeCategory === "music" && (
          <>
            {artistRecord.hook_preview_url && (
              <HookPlayer
                audioUrl={artistRecord.hook_preview_url}
                trackTitle={
                  artistRecord.presave_track_title || "האזנת הצצה • Hook"
                }
                accentColor={theme.hex}
              />
            )}
            {!artistRecord.hook_preview_url &&
              getYoutubeEmbedUrl(artistRecord.youtube_url) && (
                <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/80 shadow-xl">
                  <div className="aspect-video w-full">
                    <iframe
                      src={getYoutubeEmbedUrl(artistRecord.youtube_url)!}
                      title={artistRecord.presave_track_title || artistName}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  </div>
                </div>
              )}

            <TrackGallery
              artistId={artistRecord.id}
              artistSlug={artistRecord.artist_slug}
              defaultCoverUrl={defaultCover}
              accentHex={theme.hex}
              isOwner={isOwner}
            />

            {(artistRecord.release_mode === "pre_save" ||
              Boolean(artistRecord.presave_track_title) ||
              Boolean(artistRecord.presave_release_date)) && (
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
            )}

            {campaign && variants && variants.length > 0 && !campaignHidden && (
              <div
                className={`space-y-2 ${campaignHidden ? "opacity-60" : ""}`}
              >
                {isOwner && (
                  <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs">
                    <span className="font-bold text-zinc-300">
                      {campaignHidden
                        ? "קמפיין הצבעה זה בארכיון (מוסתר מהקהל)"
                        : "ניהול קמפיין הצבעה"}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={campaignBusy}
                        onClick={handleArchiveCampaign}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-bold cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>
                          {campaignHidden ? "החזר מהארכיון" : "העבר לארכיון"}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={campaignBusy}
                        onClick={handleDeleteCampaign}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>מחק</span>
                      </button>
                    </div>
                  </div>
                )}

                <ListenerLanding
                  campaign={campaign}
                  variants={variants}
                  rawSource={rawSource}
                  refBy={refBy}
                  isOwner={isOwner}
                />
              </div>
            )}
          </>
        )}

        {activeCategory === "tour" && (
          <TourDates
            artistName={artistName}
            shows={artistRecord.tour_shows || []}
            onTrackEvent={trackEvent}
          />
        )}

        {activeCategory === "lyrics" &&
          (artistRecord.lyrics_text?.trim() ? (
            <LyricsStoryCard
              artistName={artistName}
              trackTitle={
                artistRecord.lyrics_track_title ||
                artistRecord.presave_track_title ||
                artistName
              }
              lyrics={artistRecord.lyrics_text}
              onTrackEvent={trackEvent}
            />
          ) : (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-8 text-center space-y-3">
              <p className="text-sm font-bold text-zinc-300">
                טרם פורסמו מילות שירים בעמוד של {artistName}.
              </p>
              {isOwner && (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 text-xs font-black text-zinc-950 hover:bg-emerald-400 transition"
                >
                  <span>הוסף מילים וסטורי בדשבורד</span>
                </Link>
              )}
            </div>
          ))}

        {activeCategory === "community" && (
          <>
            <VipFanPass
              artistId={artistRecord.id}
              artistName={artistName}
              artistSlug={artistRecord.artist_slug}
              accentHex={theme.hex}
            />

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
