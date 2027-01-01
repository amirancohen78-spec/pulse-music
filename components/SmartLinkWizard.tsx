"use client";

import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Disc3,
  Headphones,
  Image as ImageIcon,
  Link2,
  Loader2,
  Music,
  Play,
  Rocket,
  Smartphone,
  Sparkles,
  Square,
  Upload,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface SmartLinkWizardProps {
  artist: {
    id: string;
    artist_name: string;
    artist_slug: string;
    cover_url: string | null;
    banner_url?: string | null;
    spotify_url: string | null;
    apple_music_url: string | null;
    youtube_url: string | null;
    hook_preview_url: string | null;
    presave_track_title?: string | null;
    release_mode: "pre_save" | "live";
  };
  onPublished: () => void;
}

const STEPS = [
  { id: 1, title: "שיר וקישורים", icon: Link2 },
  { id: 2, title: "עטיפה ורקע", icon: ImageIcon },
  { id: 3, title: "הצצת 15 שניות", icon: Music },
  { id: 4, title: "שיגור ופרסום", icon: Rocket },
];

export function SmartLinkWizard({ artist, onPublished }: SmartLinkWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [trackTitle, setTrackTitle] = useState(
    artist.presave_track_title || artist.artist_name || "",
  );
  const [artistName, setArtistName] = useState(artist.artist_name || "");
  const [spotifyUrl, setSpotifyUrl] = useState(artist.spotify_url || "");
  const [appleMusicUrl, setAppleMusicUrl] = useState(
    artist.apple_music_url || "",
  );
  const [youtubeUrl, setYoutubeUrl] = useState(artist.youtube_url || "");

  const [coverUrl, setCoverUrl] = useState(artist.cover_url || "");
  const [bannerUrl, setBannerUrl] = useState(artist.banner_url || "");
  const [autoBlurBg, setAutoBlurBg] = useState(true);

  const [hookUrl, setHookUrl] = useState(artist.hook_preview_url || "");
  const [hookStartSec, setHookStartSec] = useState<number>(0);
  const [audioDuration, setAudioDuration] = useState<number>(60);
  const [previewPlaying, setPreviewPlaying] = useState(false);

  const [importingSpotify, setImportingSpotify] = useState(false);
  const [importingYoutube, setImportingYoutube] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedSuccess, setPublishedSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const snippetTimerRef = useRef<number | null>(null);

  async function handleSpotifyAutofill() {
    if (!spotifyUrl.trim()) {
      alert("הדבק תחילה קישור שיר או אלבום מ-Spotify");
      return;
    }
    setImportingSpotify(true);
    try {
      const res = await fetch("/api/spotify-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: spotifyUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "לא ניתן היה לשאוב נתונים מהקישור");
      } else {
        if (data.title) setTrackTitle(data.title);
        if (data.thumbnail_url) setCoverUrl(data.thumbnail_url);
      }
    } finally {
      setImportingSpotify(false);
    }
  }

  async function handleYoutubeAutofill() {
    if (!youtubeUrl.trim()) {
      alert("הדבק תחילה קישור שיר או קליפ מ-YouTube");
      return;
    }
    setImportingYoutube(true);
    try {
      const res = await fetch("/api/youtube-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: youtubeUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "לא ניתן היה לשאוב נתונים מקישור ה-YouTube הזה");
        return;
      }
      if (data.title) setTrackTitle(data.title);
      if (data.author_name && !artistName) setArtistName(data.author_name);
      if (data.thumbnail_url) setCoverUrl(data.thumbnail_url);
    } catch {
      alert("שגיאה בחיבור לשרת השאיבה");
    } finally {
      setImportingYoutube(false);
    }
  }

  async function handleUploadImage(file: File, target: "cover" | "banner") {
    setUploadingImage(true);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${artist.id}/wizard_${target}_${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from("sketches")
      .upload(path, file, { upsert: true });

    if (error) {
      alert("שגיאה בהעלאת התמונה: " + error.message);
    } else {
      const { data } = supabase.storage.from("sketches").getPublicUrl(path);
      if (target === "cover") setCoverUrl(data.publicUrl);
      else setBannerUrl(data.publicUrl);
    }
    setUploadingImage(false);
  }

  async function handleUploadAudio(file: File) {
    setUploadingAudio(true);
    const ext = file.name.split(".").pop() || "mp3";
    const path = `${artist.id}/wizard_hook_${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from("sketches")
      .upload(path, file, { upsert: true });

    if (error) {
      alert("שגיאה בהעלאת האודיו: " + error.message);
    } else {
      const { data } = supabase.storage.from("sketches").getPublicUrl(path);
      setHookUrl(data.publicUrl);
      setHookStartSec(0);
    }
    setUploadingAudio(false);
  }

  function toggle15SecPreview() {
    const audio = audioRef.current;
    if (!audio || !hookUrl) return;

    if (previewPlaying) {
      audio.pause();
      if (snippetTimerRef.current) window.clearTimeout(snippetTimerRef.current);
      setPreviewPlaying(false);
      return;
    }

    audio.currentTime = hookStartSec;
    void audio.play();
    setPreviewPlaying(true);

    if (snippetTimerRef.current) window.clearTimeout(snippetTimerRef.current);
    snippetTimerRef.current = window.setTimeout(() => {
      audio.pause();
      setPreviewPlaying(false);
    }, 15000);
  }

  async function handleLaunchPage() {
    setPublishing(true);

    const artistUpdates: Record<string, unknown> = {
      artist_name: artistName.trim() || artist.artist_name,
      spotify_url: spotifyUrl.trim() || artist.spotify_url || null,
      apple_music_url: appleMusicUrl.trim() || artist.apple_music_url || null,
      youtube_url: youtubeUrl.trim() || artist.youtube_url || null,
      release_mode: "live",
    };

    // לעולם לא דורס תמונת פרופיל קיימת של האמן
    if (!artist.cover_url && coverUrl.trim()) {
      artistUpdates.cover_url = coverUrl.trim();
    }

    const { error: artistErr } = await supabase
      .from("artists")
      .update(artistUpdates)
      .eq("id", artist.id);

    if (artistErr) {
      setPublishing(false);
      alert("שגיאה בעדכון פרטי האמן: " + artistErr.message);
      return;
    }

    // שמירת השיר החדש כרשומה נפרדת בגלריית השירים (עם התמונה שלו)
    const { error: trackErr } = await supabase.from("artist_tracks").insert({
      artist_id: artist.id,
      title: trackTitle.trim() || "סינגל חדש",
      cover_url: coverUrl.trim() || null,
      audio_url: hookUrl.trim() || youtubeUrl.trim() || spotifyUrl.trim() || "",
      is_archived: false,
    });

    setPublishing(false);

    if (trackErr) {
      alert("שגיאה בהוספת השיר לגלריה: " + trackErr.message);
      return;
    }

    setPublishedSuccess(true);
    setTrackTitle("");
    setCoverUrl("");
    setHookUrl("");
    setYoutubeUrl("");
    setSpotifyUrl("");
    setAppleMusicUrl("");
    onPublished();
  }

  const publicPageUrl =
    "https://" + "pulse-il.vercel.app/" + artist.artist_slug;

  return (
    <section
      dir="rtl"
      className="rounded-3xl border border-purple-500/30 bg-gradient-to-b from-zinc-900/90 to-zinc-950 p-5 sm:p-7 shadow-2xl space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-3 py-0.5 text-[11px] font-black text-purple-300">
            <Sparkles className="h-3 w-3" />
            <span>SMART LINK STEPPER WIZARD</span>
          </span>
          <h2 className="mt-1 text-xl font-black text-white">
            אשף בניית עמוד נחיתה חכם (4 שלבים)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isDone = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  isActive
                    ? "bg-emerald-500 text-zinc-950 shadow-md"
                    : isDone
                      ? "bg-purple-600/25 text-purple-200 border border-purple-500/40"
                      : "bg-zinc-950 text-zinc-400 border border-zinc-800"
                }`}
              >
                {isDone ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
                <span>
                  {s.id}. {s.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-300">
                שם הסינגל / הריליס
              </label>
              <input
                type="text"
                value={trackTitle}
                onChange={(e) => setTrackTitle(e.target.value)}
                placeholder="לדוגמה: לילה בתל אביב"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-300">
                שם האמן לתצוגה
              </label>
              <input
                type="text"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[200px]">
                <label className="mb-1 block text-xs font-bold text-emerald-400">
                  קישור Spotify (כולל שאיבה אוטומטית)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={spotifyUrl}
                  onChange={(e) => setSpotifyUrl(e.target.value)}
                  placeholder="https://spotify.com..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm text-white text-left"
                />
              </div>
              <button
                type="button"
                disabled={importingSpotify}
                onClick={() => void handleSpotifyAutofill()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
              >
                {importingSpotify ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>שאב שם ועטיפה</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Apple Music URL
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={appleMusicUrl}
                  onChange={(e) => setAppleMusicUrl(e.target.value)}
                  placeholder="https://apple.com..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm text-white text-left"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-rose-400 font-bold">
                  YouTube URL (כולל שאיבה אוטומטית)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    dir="ltr"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://youtube.com..."
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm text-white text-left"
                  />
                  <button
                    type="button"
                    disabled={importingYoutube}
                    onClick={() => void handleYoutubeAutofill()}
                    className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-rose-500/20 border border-rose-500/40 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/30 cursor-pointer"
                  >
                    {importingYoutube ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>שאב</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {step === 2 && (
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
            <h3 className="text-sm font-black text-white">
              תמונת עטיפה ריבועית (1:1)
            </h3>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-purple-500/40 bg-purple-500/10 py-3 text-xs font-bold text-purple-200 hover:bg-purple-500/20">
              {uploadingImage ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              <span>העלה תמונת עטיפה מהמחשב</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadImage(f, "cover");
                }}
              />
            </label>
            <input
              type="url"
              dir="ltr"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="או הדבק קישור לתמונה (URL)..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white text-left"
            />
          </div>

          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
            <h3 className="text-sm font-black text-white">רקע עמוד האמן</h3>
            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoBlurBg}
                onChange={(e) => setAutoBlurBg(e.target.checked)}
                className="rounded border-zinc-700"
              />
              <span>השתמש אוטומטית בעטיפה כרקע מטושטש (Glassmorphism)</span>
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 text-xs font-bold text-zinc-300 hover:text-white">
              <Upload className="h-4 w-4" />
              <span>או העלה תמונת באנר ייעודית</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadImage(f, "banner");
                }}
              />
            </label>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-white">
                נגן הצצה אינטראקטיבי (15 שניות שיא)
              </h3>
              <p className="text-xs text-zinc-400">
                העלה קובץ MP3/WAV ובחר מאיזו שנייה תתחיל ההצצה למאזינים
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-xs font-black text-zinc-950 hover:bg-emerald-400">
              {uploadingAudio ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              <span>העלה קובץ אודיו</span>
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadAudio(f);
                }}
              />
            </label>
          </div>

          {hookUrl && (
            <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
              <audio
                ref={audioRef}
                src={hookUrl}
                onLoadedMetadata={(e) =>
                  setAudioDuration(
                    Math.max(15, Math.floor(e.currentTarget.duration || 60)),
                  )
                }
                onEnded={() => setPreviewPlaying(false)}
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-400">
                  נקודת התחלה: שנייה {hookStartSec} (עד {hookStartSec + 15})
                </span>
                <button
                  type="button"
                  onClick={toggle15SecPreview}
                  className="inline-flex items-center gap-1.5 rounded-full bg-purple-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-purple-500 cursor-pointer"
                >
                  {previewPlaying ? (
                    <>
                      <Square className="h-3.5 w-3.5" />
                      <span>עצור בדיקה</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>בדוק 15 שניות</span>
                    </>
                  )}
                </button>
              </div>

              <input
                type="range"
                min={0}
                max={Math.max(0, audioDuration - 15)}
                value={hookStartSec}
                onChange={(e) => setHookStartSec(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
          )}
        </div>
      )}
      {step === 4 && (
        <div className="grid items-center gap-6 md:grid-cols-12">
          <div className="flex justify-center md:col-span-5">
            <div className="w-full max-w-[260px] rounded-[2.2rem] border-4 border-zinc-800 bg-zinc-950 p-4 shadow-2xl">
              <div className="mb-2 flex items-center justify-center gap-1 text-[10px] font-bold text-zinc-400">
                <Smartphone className="h-3 w-3 text-emerald-400" />
                <span>תצוגה מקדימה בנייד</span>
              </div>

              <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 p-3.5 text-center">
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverUrl}
                    alt={trackTitle}
                    className="mx-auto aspect-square w-36 rounded-xl object-cover shadow-lg"
                  />
                ) : (
                  <div className="mx-auto flex aspect-square w-36 items-center justify-center rounded-xl bg-zinc-950 text-purple-400">
                    <Disc3 className="h-10 w-10" />
                  </div>
                )}

                <h4 className="mt-3 text-sm font-black text-white">
                  {trackTitle || "שם השיר שלך"}
                </h4>
                <p className="text-xs text-zinc-400">{artistName}</p>

                <div className="mt-3 space-y-1.5 text-xs font-bold">
                  {spotifyUrl && (
                    <div className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500/15 py-1.5 text-emerald-300">
                      <Headphones className="h-3.5 w-3.5" />
                      <span>Spotify</span>
                    </div>
                  )}
                  {appleMusicUrl && (
                    <div className="rounded-lg bg-pink-500/15 py-1.5 text-pink-300">
                      Apple Music
                    </div>
                  )}
                  {youtubeUrl && (
                    <div className="rounded-lg bg-rose-500/15 py-1.5 text-rose-300">
                      YouTube
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 md:col-span-7">
            <h3 className="text-lg font-black text-white">
              העמוד מוכן לשיגור לאוויר!
            </h3>
            <p className="text-sm leading-relaxed text-zinc-300">
              לחיצה על כפתור השיגור תעדכן מיד את עמוד האמן הציבורי שלך בכתובת{" "}
              <span dir="ltr" className="font-bold text-emerald-400">
                /{artist.artist_slug}
              </span>{" "}
              כולל נגן ההצצה והקישורים לפלטפורמות.
            </p>
            <button
              type="button"
              disabled={publishing}
              onClick={() => void handleLaunchPage()}
              className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-l from-purple-600 to-emerald-500 px-8 py-3.5 text-sm font-black text-white shadow-xl shadow-purple-500/25 transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {publishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Rocket className="h-4 w-4" />
              )}
              <span>{publishing ? "משגר לאוויר..." : "שגר ופרסם עכשיו"}</span>
            </button>

            {publishedSuccess && (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2.5">
                <p className="text-xs font-extrabold text-emerald-300">
                  העמוד שלך באוויר ומעודכן! העתק את הקישור ושתף בסטורי:
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <code
                    dir="ltr"
                    className="rounded-lg bg-zinc-950 px-3 py-1.5 text-xs text-zinc-200 border border-zinc-800"
                  >
                    {publicPageUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(publicPageUrl);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2500);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-black text-zinc-950 hover:bg-emerald-400 cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>הקישור הועתק!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>העתק קישור לשיתוף</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-zinc-800/80 pt-4">
        <button
          type="button"
          disabled={step === 1}
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white disabled:opacity-40 cursor-pointer"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          <span>שלב קודם</span>
        </button>

        {step < 4 && (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(4, s + 1))}
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-5 py-2 text-xs font-black text-zinc-950 hover:bg-white cursor-pointer"
          >
            <span>המשך לשלב {step + 1}</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  );
}
