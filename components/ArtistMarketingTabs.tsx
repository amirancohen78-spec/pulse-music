"use client";

import React, { useState } from "react";
import { Clock, FileText, Calendar, Quote } from "lucide-react";
import { PreSaveCampaign } from "./PreSaveCampaign";
import { ArtistEPK, PressPhoto } from "./ArtistEPK";
import { TourDates, ShowEvent } from "./TourDates";
import { LyricsStoryCard } from "./LyricsStoryCard";
import { WhatsAppQuickButton } from "./WhatsAppQuickButton";
import { getArtistTheme } from "@/lib/themes";

export interface ArtistMarketingData {
  id: string;
  artist_name: string;
  cover_url: string | null;
  spotify_url: string | null;
  apple_music_url: string | null;
  release_mode?: "pre_save" | "live";
  presave_track_title?: string | null;
  presave_release_date?: string | null;
  epk_genre?: string | null;
  epk_location?: string | null;
  epk_bio?: string | null;
  epk_highlights?: string[] | null;
  epk_photos?: PressPhoto[] | null;
  booking_email?: string | null;
  booking_phone?: string | null;
  tour_shows?: ShowEvent[] | null;
  lyrics_track_title?: string | null;
  lyrics_text?: string | null;
  whatsapp_phone?: string | null;
  whatsapp_community_url?: string | null;
  theme_color?: string | null;
}

interface ArtistMarketingTabsProps {
  artist: ArtistMarketingData;
  campaignCode?: string;
}

type TabKey = "presave" | "tour" | "lyrics" | "epk";

export const ArtistMarketingTabs: React.FC<ArtistMarketingTabsProps> = ({
  artist,
  campaignCode,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>("presave");
  const theme = getArtistTheme(artist.theme_color);

  const trackEvent = (eventName: string, metadata?: Record<string, string>) => {
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: campaignCode || null,
        artist_id: artist.id,
        event_type: "view",
        sub_event: eventName,
        ...metadata,
      }),
      keepalive: true,
    }).catch(() => {});
  };

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    {
      key: "presave",
      label: "השקה / Pre-Save",
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    {
      key: "tour",
      label: "הופעות",
      icon: <Calendar className="w-3.5 h-3.5" />,
    },
    {
      key: "lyrics",
      label: "מילים וסטורי",
      icon: <Quote className="w-3.5 h-3.5" />,
    },
    {
      key: "epk",
      label: "יח״צ ורדיו",
      icon: <FileText className="w-3.5 h-3.5" />,
    },
  ];

  const defaultCover = artist.cover_url || "https://unsplash.com";

  return (
    <div dir="rtl" className="w-full max-w-2xl mx-auto my-6 space-y-4">
      {/* סרגל לשוניות נקי ומותאם למובייל */}
      <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-lg">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={isActive ? { backgroundColor: theme.hex } : undefined}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-1.5 transition cursor-pointer ${
                isActive
                  ? "text-zinc-950 shadow-md"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* תוכן הלשונית הנבחרת */}
      <div>
        {activeTab === "presave" && (
          <PreSaveCampaign
            artistName={artist.artist_name}
            trackTitle={artist.presave_track_title || "הסינגל החדש"}
            coverUrl={defaultCover}
            releaseDate={artist.presave_release_date || "2027-01-15T20:00:00"}
            spotifyPreSaveUrl={artist.spotify_url || "https://spotify.com"}
            appleMusicPreSaveUrl={artist.apple_music_url || "https://apple.com"}
            onTrackEvent={trackEvent}
            onFanSubscribe={async (contact, type) => {
              trackEvent("fan_subscribe", {
                fan_contact: contact,
                contact_type: type,
              });
            }}
          />
        )}

        {activeTab === "tour" && (
          <TourDates
            artistName={artist.artist_name}
            shows={
              artist.tour_shows && artist.tour_shows.length > 0
                ? artist.tour_shows
                : [
                    {
                      id: "demo-1",
                      date: "2027-02-14T21:30:00",
                      venue: "בארבי",
                      city: "תל אביב",
                      ticketUrl: "https://barby.co.il",
                      status: "available",
                      priceLabel: "₪85",
                    },
                  ]
            }
            onTrackEvent={trackEvent}
          />
        )}

        {activeTab === "lyrics" && (
          <LyricsStoryCard
            artistName={artist.artist_name}
            trackTitle={
              artist.lyrics_track_title ||
              artist.presave_track_title ||
              "הסינגל החדש"
            }
            lyrics={
              artist.lyrics_text ||
              `כל הלילה העיר הזאת לא נרדמת\nואני מחפש את השקט בתוך הרעש\nעוד צעד אחד קדימה אל האור\nהמנגינה הזאת תיקח אותנו רחוק`
            }
            onTrackEvent={trackEvent}
          />
        )}

        {activeTab === "epk" && (
          <ArtistEPK
            artistName={artist.artist_name}
            genre={artist.epk_genre || "פופ ישראלי"}
            location={artist.epk_location || "ישראל"}
            shortBio={
              artist.epk_bio ||
              `${artist.artist_name} הוא יוצר וזמר המשלב הפקות עדכניות עם כתיבה אישית ונוגעת.`
            }
            highlights={
              artist.epk_highlights && artist.epk_highlights.length > 0
                ? artist.epk_highlights
                : ["מוזיקה מקורית", "זמין להופעות וראיונות רדיו"]
            }
            pressPhotos={
              artist.epk_photos && artist.epk_photos.length > 0
                ? artist.epk_photos
                : [{ id: "cover", url: defaultCover, caption: "תמונת פרומו" }]
            }
            bookingEmail={artist.booking_email || undefined}
            bookingPhone={artist.booking_phone || undefined}
            onTrackEvent={trackEvent}
          />
        )}
      </div>

      {/* כפתור וואטסאפ מהיר למעריצים */}
      {(artist.whatsapp_phone || artist.whatsapp_community_url) && (
        <WhatsAppQuickButton
          artistName={artist.artist_name}
          phoneNumber={artist.whatsapp_phone || undefined}
          communityInviteUrl={artist.whatsapp_community_url || undefined}
          floating={true}
          onTrackEvent={trackEvent}
        />
      )}
    </div>
  );
};
