"use client";

import React from "react";
import { MessageCircle, Users, ArrowUpLeft } from "lucide-react";

export interface WhatsAppQuickButtonProps {
  artistName: string;
  phoneNumber?: string;
  communityInviteUrl?: string;
  prefilledMessage?: string;
  floating?: boolean;
  onTrackEvent?: (eventName: string, metadata?: Record<string, string>) => void;
}

export const WhatsAppQuickButton: React.FC<WhatsAppQuickButtonProps> = ({
  artistName,
  phoneNumber,
  communityInviteUrl,
  prefilledMessage = `היי ${artistName}! הגעתי דרך עמוד האמן שלך ורציתי להגיד ש... 🎶`,
  floating = true,
  onTrackEvent,
}) => {
  const rawDigits = phoneNumber ? phoneNumber.replace(/\D/g, "") : "";
  const cleanPhone = rawDigits.startsWith("0")
    ? `972${rawDigits.slice(1)}`
    : rawDigits;

  const directWaUrl = cleanPhone
    ? `https://whatsapp.com{cleanPhone}&text=${encodeURIComponent(prefilledMessage)}`
    : "";

  const handleOpenWhatsApp = (type: "direct" | "community", url: string) => {
    if (!url) return;
    onTrackEvent?.(`whatsapp_${type}_click`, { artistName });

    const isMobile =
      typeof navigator !== "undefined" &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
      window.location.href = url;
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  if (!directWaUrl && !communityInviteUrl) return null;

  return (
    <>
      <div
        dir="rtl"
        className="w-full max-w-2xl mx-auto bg-gradient-to-l from-emerald-950/80 via-zinc-900 to-zinc-900 text-white rounded-3xl border border-emerald-500/30 shadow-2xl p-5 text-right"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#25D366]/15 text-[#25D366] border border-[#25D366]/30">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>קשר ישיר בוואטסאפ</span>
            </span>
            <h3 className="text-lg font-extrabold tracking-tight">
              דברו ישירות עם {artistName}
            </h3>
            <p className="text-xs text-zinc-400">
              תגובות על השיר החדש, עדכונים לפני כולם והזמנות להופעות קרובות
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {directWaUrl && (
              <button
                type="button"
                onClick={() => handleOpenWhatsApp("direct", directWaUrl)}
                className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-zinc-950 font-bold text-xs flex items-center gap-1.5 transition shadow-md cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>שלח הודעה אישית</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </button>
            )}

            {communityInviteUrl && (
              <button
                type="button"
                onClick={() =>
                  handleOpenWhatsApp("community", communityInviteUrl)
                }
                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs flex items-center gap-1.5 transition border border-zinc-700 cursor-pointer"
              >
                <Users className="w-4 h-4 text-[#25D366]" />
                <span>קבוצת עדכונים VIP</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {floating && (directWaUrl || communityInviteUrl) && (
        <button
          type="button"
          onClick={() =>
            handleOpenWhatsApp(
              directWaUrl ? "direct" : "community",
              directWaUrl || communityInviteUrl || "",
            )
          }
          title={`שלח וואטסאפ ל-${artistName}`}
          className="fixed bottom-24 left-5 z-50 h-14 px-4 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-zinc-950 font-extrabold text-xs shadow-2xl flex items-center gap-2 transition-transform hover:scale-105 cursor-pointer"
        >
          <MessageCircle className="w-6 h-6 fill-zinc-950/10" />
          <span className="hidden sm:inline">וואטסאפ מהיר</span>
        </button>
      )}
    </>
  );
};
