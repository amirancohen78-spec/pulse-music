"use client";

import React from "react";
import { Smartphone, Music, ExternalLink, Clock } from "lucide-react";
import { getArtistTheme } from "@/lib/themes";

interface LiveMobilePreviewProps {
  artistName: string;
  trackTitle?: string;
  coverUrl?: string;
  bannerUrl?: string;
  releaseMode: "pre_save" | "live";
  themeColor?: string;
  spotifyUrl?: string;
  appleMusicUrl?: string;
  youtubeUrl?: string;
}

export const LiveMobilePreview: React.FC<LiveMobilePreviewProps> = ({
  artistName,
  trackTitle,
  coverUrl,
  bannerUrl,
  releaseMode,
  themeColor,
  spotifyUrl,
  appleMusicUrl,
  youtubeUrl,
}) => {
  const theme = getArtistTheme(themeColor);

  return (
    <div dir="rtl" className="flex flex-col items-center space-y-3">
      <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-400">
        <Smartphone className="w-4 h-4" style={{ color: theme.hex }} />
        <span>תצוגה מקדימה חיה במובייל</span>
      </div>

      {/* מסגרת אייפון */}
      <div className="w-[300px] h-[580px] rounded-[42px] border-[8px] border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden flex flex-col relative ring-1 ring-zinc-700/60">
        {/* Notch עליון */}
        <div className="w-28 h-5 bg-zinc-900 rounded-b-2xl mx-auto z-20 shrink-0" />

        {/* תוכן המסך הדינמי */}
        <div
          className={`flex-1 overflow-y-auto bg-gradient-to-b ${theme.bgGradient} text-white px-4 pb-6 pt-2 flex flex-col items-center text-center space-y-4`}
        >
          {/* באנר ותמונת פרופיל */}
          <div className="relative w-full flex flex-col items-center">
            <div className="w-full h-24 rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800/80">
              {bannerUrl || coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={bannerUrl || coverUrl}
                  alt="Preview Banner"
                  className={`w-full h-full object-cover ${
                    bannerUrl ? "opacity-85" : "blur-md scale-110 opacity-60"
                  }`}
                />
              ) : (
                <div className="w-full h-full bg-zinc-900" />
              )}
            </div>

            <div
              className={`relative -mt-10 w-20 h-20 rounded-2xl overflow-hidden border-2 border-zinc-950 shadow-xl ring-2 ${theme.ringColor} bg-zinc-900 flex items-center justify-center`}
            >
              {coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={coverUrl}
                  alt={artistName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Music className="w-8 h-8" style={{ color: theme.hex }} />
              )}
            </div>
          </div>

          {/* תגית סטטוס ושם אמן */}
          <div className="space-y-1">
            <span
              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}
            >
              {releaseMode === "pre_save"
                ? "בקרוב בחוץ • Pre-Save"
                : "הסינגל החדש באוויר"}
            </span>
            <h4 className="text-lg font-extrabold leading-tight">
              {artistName || "שם האמן שלך"}
            </h4>
            {trackTitle && (
              <p className="text-xs text-zinc-400">{trackTitle}</p>
            )}
          </div>

          {/* תצוגת מצב Pre-Save או כפתורי האזנה */}
          {releaseMode === "pre_save" ? (
            <div className="w-full rounded-2xl bg-zinc-900/90 border border-zinc-800 p-3 space-y-3">
              <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-zinc-300">
                <Clock className="w-3.5 h-3.5" style={{ color: theme.hex }} />
                <span>ספירה לאחור להשקה</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 bg-zinc-950 p-2 rounded-xl border border-zinc-800/80">
                {["ימים", "שעות", "דקות", "שניות"].map((unit) => (
                  <div key={unit} className="flex flex-col items-center">
                    <span
                      className="text-sm font-black tabular-nums"
                      style={{ color: theme.hex }}
                    >
                      00
                    </span>
                    <span className="text-[9px] text-zinc-500">{unit}</span>
                  </div>
                ))}
              </div>
              <div
                className={`w-full py-2 rounded-xl text-zinc-950 font-bold text-xs ${theme.buttonBg}`}
              >
                Pre-Save ב-Spotify
              </div>
            </div>
          ) : (
            <div className="w-full space-y-2">
              {[
                { label: "האזנה ב-Spotify", active: Boolean(spotifyUrl) },
                {
                  label: "האזנה ב-Apple Music",
                  active: Boolean(appleMusicUrl),
                },
                { label: "צפייה ב-YouTube", active: Boolean(youtubeUrl) },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-between border ${
                    item.active
                      ? "bg-zinc-900 border-zinc-700 text-white"
                      : "bg-zinc-900/40 border-zinc-800/60 text-zinc-500"
                  }`}
                >
                  <span>{item.label}</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
