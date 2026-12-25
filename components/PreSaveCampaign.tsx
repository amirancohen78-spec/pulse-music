"use client";

import React, { useState, useEffect } from "react";

interface PreSaveProps {
  artistName: string;
  trackTitle: string;
  coverUrl: string;
  releaseDate: string; // פורמט ISO, לדוגמה: "2026-12-31T20:00:00"
  spotifyPreSaveUrl: string;
  appleMusicPreSaveUrl: string;
  spotifyLiveUrl?: string;
  onTrackEvent?: (eventName: string, metadata?: Record<string, string>) => void;
  onFanSubscribe?: (
    contact: string,
    type: "email" | "whatsapp",
  ) => Promise<void>;
}

export const PreSaveCampaign: React.FC<PreSaveProps> = ({
  artistName,
  trackTitle,
  coverUrl,
  releaseDate,
  spotifyPreSaveUrl,
  appleMusicPreSaveUrl,
  spotifyLiveUrl,
  onTrackEvent,
  onFanSubscribe,
}) => {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [isReleased, setIsReleased] = useState(false);
  const [contact, setContact] = useState("");
  const [contactType, setContactType] = useState<"whatsapp" | "email">(
    "whatsapp",
  );
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const targetTime = new Date(releaseDate).getTime();

    const updateTimer = () => {
      const now = Date.now();
      const diff = targetTime - now;

      if (diff <= 0) {
        setIsReleased(true);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [releaseDate]);

  const handlePlatformClick = (platform: "spotify" | "apple", url: string) => {
    onTrackEvent?.(isReleased ? `listen_${platform}` : `presave_${platform}`, {
      trackTitle,
      platform,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact.trim()) return;
    setLoading(true);
    try {
      await onFanSubscribe?.(contact, contactType);
      onTrackEvent?.("fan_capture_submit", { contactType });
      setSubscribed(true);
      setContact("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="max-w-md mx-auto bg-zinc-900 text-white rounded-2xl overflow-hidden shadow-2xl border border-zinc-800 p-5"
    >
      {/* תמונת עטיפה ופרטי השיר */}
      <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-5 shadow-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverUrl}
          alt={trackTitle}
          className="w-full h-full object-cover"
        />
        <span className="absolute top-3 right-3 bg-emerald-500 text-black text-xs font-bold px-3 py-1 rounded-full shadow">
          {isReleased ? "🔥 בחוץ עכשיו!" : "⏳ בקרוב בחנויות"}
        </span>
      </div>

      {/* טיימר ספירה לאחור */}
      {!isReleased && (
        <div className="grid grid-cols-4 gap-2 text-center bg-zinc-950/80 p-3 rounded-xl border border-zinc-800 mb-6">
          {[
            { label: "ימים", value: timeLeft.days },
            { label: "שעות", value: timeLeft.hours },
            { label: "דקות", value: timeLeft.minutes },
            { label: "שניות", value: timeLeft.seconds },
          ].map((item) => (
            <div key={item.label} className="flex flex-col items-center">
              <span className="text-2xl font-black text-emerald-400 tabular-nums">
                {String(item.value).padStart(2, "0")}
              </span>
              <span className="text-[11px] text-zinc-400 mt-0.5">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* כפתורי פעולה (Pre-Save או האזנה) */}
      <div className="space-y-3 mb-6">
        <button
          onClick={() =>
            handlePlatformClick(
              "spotify",
              isReleased && spotifyLiveUrl ? spotifyLiveUrl : spotifyPreSaveUrl,
            )
          }
          className="w-full py-3.5 px-4 bg-[#1DB954] hover:bg-[#1ed760] text-black font-bold rounded-xl transition flex items-center justify-center gap-2 shadow-md cursor-pointer"
        >
          <span>
            {isReleased ? "האזינו עכשיו ב-Spotify" : "Pre-Save ב-Spotify"}
          </span>
        </button>

        <button
          onClick={() => handlePlatformClick("apple", appleMusicPreSaveUrl)}
          className="w-full py-3.5 px-4 bg-white hover:bg-zinc-200 text-black font-bold rounded-xl transition flex items-center justify-center gap-2 shadow-md cursor-pointer"
        >
          <span>
            {isReleased
              ? "האזינו עכשיו ב-Apple Music"
              : "Pre-Save ב-Apple Music"}
          </span>
        </button>
      </div>

      {/* איסוף קהל לתזכורת השקה */}
      {!isReleased && (
        <div className="border-t border-zinc-800 pt-4">
          <p className="text-xs text-zinc-300 text-center mb-3">
            רוצים לקבל הודעה אישית ברגע שהשיר עולה לאוויר?
          </p>

          {subscribed ? (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm text-center py-2.5 rounded-xl">
              נרשמת בהצלחה! נעדכן אותך ברגע שזה יוצא 🎶
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="space-y-2">
              <div className="flex gap-2 justify-center text-xs mb-2">
                <button
                  type="button"
                  onClick={() => setContactType("whatsapp")}
                  className={`px-3 py-1 rounded-full cursor-pointer ${
                    contactType === "whatsapp"
                      ? "bg-emerald-600 text-white"
                      : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  וואטסאפ
                </button>
                <button
                  type="button"
                  onClick={() => setContactType("email")}
                  className={`px-3 py-1 rounded-full cursor-pointer ${
                    contactType === "email"
                      ? "bg-emerald-600 text-white"
                      : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  אימייל
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type={contactType === "email" ? "email" : "tel"}
                  required
                  dir="ltr"
                  placeholder={
                    contactType === "email" ? "name@example.com" : "050-0000000"
                  }
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-zinc-100 hover:bg-white text-black font-bold text-sm px-4 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  {loading ? "..." : "עדכנו אותי"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
