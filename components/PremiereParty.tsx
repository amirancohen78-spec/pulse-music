"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Timer,
  Sparkles,
  Settings,
  Upload,
  ExternalLink,
  PartyPopper,
} from "lucide-react";

interface PremiereData {
  artist_slug: string;
  user_id: string;
  is_active: boolean;
  track_title: string;
  premiere_date: string;
  audio_url: string;
  youtube_premiere_url: string;
}

export default function PremiereParty({
  artistSlug,
  artistUserId,
}: {
  artistSlug: string;
  artistUserId?: string;
}) {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [premiere, setPremiere] = useState<PremiereData | null>(null);
  const [timeLeft, setTimeLeft] = useState<{
    d: number;
    h: number;
    m: number;
    s: number;
  } | null>(null);
  const [isReleased, setIsReleased] = useState(false);

  // מצב עריכה לאמן
  const [showEditor, setShowEditor] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [trackTitle, setTrackTitle] = useState("הסינגל החדש בבכורה עולמית!");
  const [premiereDate, setPremiereDate] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const isOwner = Boolean(
    currentUserId &&
    (currentUserId === artistUserId || userEmail === "amirancohen78@gmail.com"),
  );

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
      setUserEmail(data.user?.email || null);
    });
    void loadPremiere();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistSlug]);

  useEffect(() => {
    if (!premiere?.is_active || !premiere?.premiere_date) return;

    const updateTimer = () => {
      const target = new Date(premiere.premiere_date).getTime();
      const now = Date.now();
      const diff = target - now;

      if (diff <= 0) {
        setIsReleased(true);
        setTimeLeft(null);
      } else {
        setIsReleased(false);
        setTimeLeft({
          d: Math.floor(diff / (1000 * 60 * 60 * 24)),
          h: Math.floor((diff / (1000 * 60 * 60)) % 24),
          m: Math.floor((diff / 1000 / 60) % 60),
          s: Math.floor((diff / 1000) % 60),
        });
      }
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [premiere]);

  async function loadPremiere() {
    const { data } = await supabase
      .from("artist_premieres")
      .select("*")
      .eq("artist_slug", artistSlug)
      .maybeSingle();

    if (data) {
      const typed = data as PremiereData;
      setPremiere(typed);
      setIsActive(typed.is_active);
      setTrackTitle(typed.track_title);
      setAudioUrl(typed.audio_url || "");
      setYoutubeUrl(typed.youtube_premiere_url || "");
      if (typed.premiere_date) {
        const localIso = new Date(typed.premiere_date)
          .toISOString()
          .slice(0, 16);
        setPremiereDate(localIso);
      }
    }
  }
  async function handleSavePremiere(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUserId) return;
    setSaving(true);

    let finalAudioUrl = audioUrl;

    if (audioFile) {
      const fileExt = audioFile.name.split(".").pop();
      const filePath = `premieres/${currentUserId}/${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("demos")
        .upload(filePath, audioFile);

      if (uploadError) {
        alert("שגיאה בהעלאת הקובץ: " + uploadError.message);
        setSaving(false);
        return;
      }

      const { data: pub } = supabase.storage
        .from("demos")
        .getPublicUrl(filePath);
      finalAudioUrl = pub.publicUrl;
      setAudioUrl(finalAudioUrl);
    }

    const isoDate = premiereDate
      ? new Date(premiereDate).toISOString()
      : new Date().toISOString();

    const { error } = await supabase.from("artist_premieres").upsert({
      artist_slug: artistSlug,
      user_id: currentUserId,
      is_active: isActive,
      track_title: trackTitle.trim(),
      premiere_date: isoDate,
      audio_url: finalAudioUrl,
      youtube_premiere_url: youtubeUrl.trim(),
      updated_at: new Date().toISOString(),
    });

    setSaving(false);
    if (!error) {
      setAudioFile(null);
      setShowEditor(false);
      void loadPremiere();
    }
  }

  if ((!premiere || !premiere.is_active) && !isOwner) return null;

  return (
    <section
      dir="rtl"
      className="my-6 rounded-3xl border border-cyan-500/40 bg-gradient-to-br from-cyan-950/30 via-zinc-900 to-zinc-950 p-6 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
            {isReleased ? (
              <PartyPopper className="w-5 h-5" />
            ) : (
              <Timer className="w-5 h-5" />
            )}
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <span>
                {isReleased
                  ? "הסינגל החדש באוויר! 🎉"
                  : "מסיבת השקה וספירה לאחור ⏳"}
              </span>
              <Sparkles className="w-4 h-4 text-cyan-400" />
            </h2>
            {premiere?.is_active && (
              <span className="text-xs text-cyan-300 font-bold">
                {premiere.track_title}
              </span>
            )}
          </div>
        </div>

        {isOwner && (
          <button
            type="button"
            onClick={() => setShowEditor(!showEditor)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 px-3.5 py-2 text-xs font-extrabold text-zinc-950 transition cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>{showEditor ? "סגור הגדרות השקה" : "הגדר מסיבת השקה"}</span>
          </button>
        )}
      </div>

      {/* טופס ניהול לאמן */}
      {isOwner && showEditor && (
        <form
          onSubmit={handleSavePremiere}
          className="mb-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-3"
        >
          <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-cyan-500 w-4 h-4"
            />
            <span>הפעל ספירה לאחור בעמוד האמן</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                שם הסינגל המושק
              </label>
              <input
                type="text"
                required
                value={trackTitle}
                onChange={(e) => setTrackTitle(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                תאריך ושעת ההשקה
              </label>
              <input
                type="datetime-local"
                required
                dir="ltr"
                value={premiereDate}
                onChange={(e) => setPremiereDate(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-cyan-300 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              קישור להשקת YouTube (אופציונלי)
            </label>
            <input
              type="url"
              dir="ltr"
              placeholder="https://youtube.com..."
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              או העלאת קובץ השיר לחשיפה אוטומטית (MP3/WAV)
            </label>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-zinc-400 file:ml-3 file:rounded-lg file:border-0 file:bg-cyan-500 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-black"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{saving ? "שומר..." : "שמור מסיבת השקה"}</span>
          </button>
        </form>
      )}

      {/* תצוגה לקהל */}
      {premiere && premiere.is_active ? (
        isReleased ? (
          <div className="rounded-2xl border border-cyan-500/30 bg-zinc-950/90 p-4 space-y-3">
            <p className="text-sm font-extrabold text-cyan-300">
              🎶 ההמתנה הסתיימה! האזינו עכשיו ל-{premiere.track_title}:
            </p>
            {premiere.audio_url && (
              <audio
                controls
                src={premiere.audio_url}
                className="w-full h-11 rounded-xl"
              />
            )}
            {premiere.youtube_premiere_url && (
              <a
                href={premiere.youtube_premiere_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF0000] hover:bg-[#CC0000] px-4 py-2.5 text-xs font-bold text-white transition"
              >
                <ExternalLink className="w-4 h-4" />
                <span>צפו בהשקה החיה ב-YouTube</span>
              </a>
            )}
          </div>
        ) : (
          timeLeft && (
            <div
              className="grid grid-cols-4 gap-2 sm:gap-4 text-center pt-2"
              dir="ltr"
            >
              {[
                { label: "ימים", val: timeLeft.d },
                { label: "שעות", val: timeLeft.h },
                { label: "דקות", val: timeLeft.m },
                { label: "שניות", val: timeLeft.s },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-cyan-500/30 bg-zinc-950/90 p-3 shadow-inner"
                >
                  <span className="block text-2xl sm:text-3xl font-black font-mono text-cyan-400">
                    {String(item.val).padStart(2, "0")}
                  </span>
                  <span className="text-[11px] text-zinc-400 font-bold">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          )
        )
      ) : (
        isOwner && (
          <p className="text-xs text-zinc-400">
            מסיבת ההשקה כבויה כרגע. לחץ על &quot;הגדר מסיבת השקה&quot; כדי
            להפעיל שעון עצר לסינגל הבא שלך!
          </p>
        )
      )}
    </section>
  );
}
