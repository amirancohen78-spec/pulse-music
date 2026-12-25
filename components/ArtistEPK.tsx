"use client";

import React, { useState } from "react";
import {
  FileText,
  Download,
  Copy,
  Check,
  Mail,
  Phone,
  Music,
  Image as ImageIcon,
  Award,
} from "lucide-react";

export interface PressPhoto {
  id: string;
  url: string;
  caption?: string;
}

export interface ArtistEPKProps {
  artistName: string;
  genre: string;
  location?: string;
  shortBio: string;
  highlights?: string[];
  pressPhotos: PressPhoto[];
  singleTitle?: string;
  singleAudioUrl?: string;
  bookingEmail?: string;
  bookingPhone?: string;
  onTrackEvent?: (eventName: string, metadata?: Record<string, string>) => void;
}

export const ArtistEPK: React.FC<ArtistEPKProps> = ({
  artistName,
  genre,
  location = "ישראל",
  shortBio,
  highlights = [],
  pressPhotos,
  singleTitle,
  singleAudioUrl,
  bookingEmail,
  bookingPhone,
  onTrackEvent,
}) => {
  const [copiedBio, setCopiedBio] = useState(false);

  const handleCopyBio = async () => {
    try {
      await navigator.clipboard.writeText(shortBio);
      setCopiedBio(true);
      onTrackEvent?.("epk_copy_bio", { artistName });
      setTimeout(() => setCopiedBio(false), 2500);
    } catch {
      // fallback if clipboard blocked
    }
  };

  const handleDownloadAsset = (
    type: "photo" | "audio",
    url: string,
    label: string,
  ) => {
    onTrackEvent?.(`epk_download_${type}`, { label });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-2xl mx-auto bg-zinc-900 text-white rounded-3xl border border-zinc-800 shadow-2xl overflow-hidden p-6 space-y-6 text-right"
    >
      {/* כותרת עליונה */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 mb-2">
            <FileText className="w-3.5 h-3.5" />
            <span>תיק עיתונות דיגיטלי • EPK</span>
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight">
            {artistName}
          </h2>
          <p className="text-sm text-zinc-400 mt-0.5">
            {genre} • {location}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyBio}
          className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold flex items-center gap-2 transition cursor-pointer border border-zinc-700"
        >
          {copiedBio ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              <span className="text-emerald-400">הביוגרפיה הועתקה!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 text-zinc-300" />
              <span>העתק טקסט ליח״צ</span>
            </>
          )}
        </button>
      </div>

      {/* ביוגרפיה רשמית */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-zinc-300">
          אודות האמן (קומוניקט)
        </h3>
        <p className="text-sm text-zinc-300 leading-relaxed bg-zinc-950/70 p-4 rounded-2xl border border-zinc-800/80 whitespace-pre-line">
          {shortBio}
        </p>
      </div>

      {/* הישגים ונקודות בולטות */}
      {highlights.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-zinc-300 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-400" />
            <span>נקודות בולטות</span>
          </h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {highlights.map((item, idx) => (
              <li
                key={idx}
                className="text-xs text-zinc-300 bg-zinc-950/60 border border-zinc-800/80 px-3.5 py-2.5 rounded-xl flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* רצועת רדיו להאזנה והורדה */}
      {singleAudioUrl && (
        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Music className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-bold">
                סינגל לשידור: {singleTitle || "רצועה מובילה"}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                handleDownloadAsset(
                  "audio",
                  singleAudioUrl,
                  singleTitle || "single",
                )
              }
              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>הורד מאסטר לרדיו</span>
            </button>
          </div>
          <audio controls src={singleAudioUrl} className="w-full h-9" />
        </div>
      )}

      {/* תמונות יח״צ להורדה */}
      {pressPhotos.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-zinc-300 flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4 text-purple-400" />
            <span>תמונות יח״צ להורדה (ללא זכויות יוצרים לכתבות)</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {pressPhotos.map((photo) => (
              <div
                key={photo.id}
                className="group relative aspect-square rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={photo.caption || artistName}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadAsset(
                      "photo",
                      photo.url,
                      photo.caption || photo.id,
                    )
                  }
                  className="absolute bottom-2 right-2 left-2 py-1.5 px-2 rounded-xl bg-black/80 hover:bg-emerald-500 hover:text-black text-white text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer backdrop-blur-sm"
                >
                  <Download className="w-3 h-3" />
                  <span>הורדת תמונה</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* פרטי יצירת קשר ליח״צ ובוקינג */}
      {(bookingEmail || bookingPhone) && (
        <div className="border-t border-zinc-800 pt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-zinc-400">
            לתיאום ראיונות, רדיו והופעות:
          </span>
          <div className="flex flex-wrap gap-2">
            {bookingEmail && (
              <a
                href={`mailto:${bookingEmail}`}
                onClick={() => onTrackEvent?.("epk_contact_email")}
                className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Mail className="w-3.5 h-3.5 text-emerald-400" />
                <span>{bookingEmail}</span>
              </a>
            )}
            {bookingPhone && (
              <a
                href={`tel:${bookingPhone}`}
                onClick={() => onTrackEvent?.("epk_contact_phone")}
                className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span dir="ltr">{bookingPhone}</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
