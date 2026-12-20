"use client";

import { useState } from "react";
import { Share2, Copy, Check } from "lucide-react";

interface ShareButtonsProps {
  artistName: string;
  artistSlug: string;
}

export default function ShareButtons({
  artistName,
  artistSlug,
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://vercel.app";

  const shareUrl = `${origin}/${artistSlug}`;
  const shareText = `בואו להאזין למוזיקה של ${artistName} ב-Pulse Music! 🎵`;

  const whatsappHref =
    "https://wa.me" + encodeURIComponent(`${shareText}\n${shareUrl}`);
  const telegramHref =
    "https://t.me" +
    encodeURIComponent(shareUrl) +
    "&text=" +
    encodeURIComponent(shareText);
  const facebookHref = "https://facebook.com" + encodeURIComponent(shareUrl);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: artistName,
          text: shareText,
          url: shareUrl,
        });
      } catch {
        // המשתמש ביטל שיתוף
      }
    } else {
      handleCopy();
    }
  };
  return (
    <div className="w-full rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-4 space-y-3">
      <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-zinc-300">
        <Share2 className="w-4 h-4 text-emerald-400" />
        <span>שתפו את העמוד עם חברים</span>
      </div>

      <div className="grid grid-cols-4 gap-2 text-xs font-bold">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="py-2.5 px-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-center transition"
        >
          WhatsApp
        </a>

        <a
          href={telegramHref}
          target="_blank"
          rel="noopener noreferrer"
          className="py-2.5 px-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/30 text-sky-300 text-center transition"
        >
          Telegram
        </a>

        <a
          href={facebookHref}
          target="_blank"
          rel="noopener noreferrer"
          className="py-2.5 px-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 text-center transition"
        >
          Facebook
        </a>

        <button
          type="button"
          onClick={handleCopy}
          className="py-2.5 px-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 inline-flex items-center justify-center gap-1 transition cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">הועתק</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>קישור</span>
            </>
          )}
        </button>
      </div>

      <button
        type="button"
        onClick={handleNativeShare}
        className="w-full py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800/80 border border-zinc-800 text-[11px] text-zinc-400 transition cursor-pointer"
      >
        שיתוף מהיר ל-Instagram / TikTok / אפליקציות נוספות
      </button>
    </div>
  );
}
