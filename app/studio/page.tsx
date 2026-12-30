"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { supabase } from "@/lib/supabase";

type TrackInput = {
  title: string;
  genre: string;
  audio_url: string;
  spotify_url: string;
  youtube_url: string;
  apple_music_url: string;
  instruments: string[];
  chords: string;
};

type AudienceReport = {
  primaryAudience: string;
  ageRange: string;
  bestPlatform: string;
  recommendedLeadTrack: string;
  marketingAngle: string;
  landingHeadline: string;
  landingCta: string;
};

const EMPTY_TRACKS: TrackInput[] = [
  {
    title: "",
    genre: "פופ",
    audio_url: "",
    spotify_url: "",
    youtube_url: "",
    apple_music_url: "",
    instruments: [],
    chords: "",
  },
  {
    title: "",
    genre: "פופ",
    audio_url: "",
    spotify_url: "",
    youtube_url: "",
    apple_music_url: "",
    instruments: [],
    chords: "",
  },
  {
    title: "",
    genre: "פופ",
    audio_url: "",
    spotify_url: "",
    youtube_url: "",
    apple_music_url: "",
    instruments: [],
    chords: "",
  },
  {
    title: "",
    genre: "פופ",
    audio_url: "",
    spotify_url: "",
    youtube_url: "",
    apple_music_url: "",
    instruments: [],
    chords: "",
  },
];

export default function ArtistStudioWizardPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [artistName, setArtistName] = useState("");
  const [socials, setSocials] = useState<Record<string, string>>({});
  const [aiEnabled, setAiEnabled] = useState(true);
  const [metaPixelId, setMetaPixelId] = useState("");
  const [tiktokPixelId, setTiktokPixelId] = useState("");

  const [campaignTitle, setCampaignTitle] = useState("");
  const [tracks, setTracks] = useState<TrackInput[]>(EMPTY_TRACKS);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [pageStats, setPageStats] = useState({
    topPlatform: "instagram",
    monthlyListeners: "",
    topAudienceNotes: "",
  });

  const [report, setReport] = useState<AudienceReport | null>(null);
  const [landingTheme, setLandingTheme] = useState<"modern" | "dark" | "warm">(
    "dark",
  );
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mobileStep, setMobileStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }
      setUserId(user.id);

      const [{ data: profile }, { data: sys }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase
          .from("system_settings")
          .select("ai_advisor_enabled")
          .eq("id", 1)
          .maybeSingle(),
      ]);

      if (profile) {
        setArtistName(profile.full_name || "");
        setSocials(profile.social_links || {});
      }
      if (sys) {
        setAiEnabled(sys.ai_advisor_enabled ?? true);
      }
    }

    void init();
  }, [router]);

  function updateTrack(index: number, field: keyof TrackInput, value: string) {
    setTracks((prev) =>
      prev.map((t, i) => (i === index ? { ...t, [field]: value } : t)),
    );
  }

  async function handleAudioFileUpload(index: number, file: File | undefined) {
    if (!file || !userId) return;
    setUploadingIndex(index);
    setErrorMsg(null);

    const ext = file.name.split(".").pop() || "mp3";
    const filePath = `${userId}/${Date.now()}-track-${index + 1}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("tracks")
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      setUploadingIndex(null);
      setErrorMsg(`שגיאה בהעלאת הקובץ: ${uploadError.message}`);
      return;
    }

    const { data: publicData } = supabase.storage
      .from("tracks")
      .getPublicUrl(filePath);

    updateTrack(index, "audio_url", publicData.publicUrl);
    if (!tracks[index].title.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      updateTrack(index, "title", cleanName);
    }
    setUploadingIndex(null);
  }
  function generateAudienceAdvice() {
    setErrorMsg(null);
    const filledTracks = tracks.filter((t) => t.title.trim().length > 0);
    if (filledTracks.length < 2) {
      setErrorMsg(
        "אנא הזן לפחות 2 שירים גמורים (מומלץ 4) כדי לנתח התאמה לקהל יעד.",
      );
      return;
    }

    const lead = filledTracks[0];
    const hasTiktok =
      Boolean(socials.tiktok) || pageStats.topPlatform === "tiktok";
    const hasSpotify =
      Boolean(socials.spotify) || pageStats.topPlatform === "spotify";

    const bestPlatform = hasTiktok
      ? "TikTok ו-Instagram Reels (קטעי 15 שניות מהפזמון)"
      : hasSpotify
        ? "Spotify Playlists וקמפיינים ממוקדים למאזיני ז'אנר"
        : "Instagram + YouTube Shorts";

    const ageRange =
      lead.genre.includes("היפ-הופ") || lead.genre.includes("אלקטרוני")
        ? "18–26 (צעירים, מאזיני פלייליסטים ורילס)"
        : "24–38 (מאזינים נאמנים שמחפשים חיבור למילים ורגש)";

    setReport({
      primaryAudience: `חובבי ${lead.genre} בישראל שמגלים מוזיקה חדשה דרך ${pageStats.topPlatform.toUpperCase()}`,
      ageRange,
      bestPlatform,
      recommendedLeadTrack: `#1 ${lead.title} (${lead.genre})`,
      marketingAngle: pageStats.topAudienceNotes
        ? `מיקוד במסרים סביב: ${pageStats.topAudienceNotes}, עם קריאה להצבעה בין 4 הגרסאות.`
        : "שיתוף מאחורי הקלעים של 4 השירים ומתן כוח לקהל לבחור את הסינגל הבא.",
      landingHeadline: `${artistName || "האמן"} – האזינו ל-4 השירים החדשים ובחרו את הפייבוריט שלכם`,
      landingCta: "האזינו עכשיו והצביעו לשיר המוביל",
    });
  }

  async function handlePublishLanding() {
    if (!userId) return;
    const filledTracks = tracks.filter((t) => t.title.trim().length > 0);
    if (!campaignTitle.trim() || filledTracks.length === 0) {
      setErrorMsg("יש להזין שם לפרויקט ולפחות שיר אחד.");
      return;
    }

    setPublishing(true);
    setErrorMsg(null);

    const slug = `${campaignTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;

    const { data: campaign, error: campErr } = await supabase
      .from("campaigns")
      .insert({
        user_id: userId,
        title: campaignTitle.trim(),
        slug,
        mode: "test",
        target_audience_report: report,
        landing_theme: landingTheme,
        meta_pixel_id: metaPixelId.trim() || null,
        tiktok_pixel_id: tiktokPixelId.trim() || null,
      })
      .select("id")
      .single();

    if (campErr || !campaign) {
      setPublishing(false);
      setErrorMsg(
        `שגיאה ביצירת הקמפיין: ${campErr?.message ?? "שגיאה לא ידועה"}`,
      );
      return;
    }

    const variantsPayload = filledTracks.map((t, idx) => ({
      campaign_id: campaign.id,
      variant_index: idx + 1,
      title: `${t.title.trim()} (${t.genre})`,
      audio_url: t.audio_url.trim() || "",
      spotify_url: t.spotify_url.trim() || null,
      youtube_url: t.youtube_url.trim() || null,
      apple_music_url: t.apple_music_url.trim() || null,
    }));

    const { error: varErr } = await supabase
      .from("track_variants")
      .insert(variantsPayload);

    setPublishing(false);

    if (varErr) {
      setErrorMsg(
        `הקמפיין נוצר אך הייתה שגיאה בשמירת השירים: ${varErr.message}`,
      );
      return;
    }

    router.push(`/dashboard/${campaign.id}`);
  }
  return (
    <main
      dir="rtl"
      className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 pb-28"
    >
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            סטודיו לאמן – העלאת 4 שירים, ייעוץ קהל יעד ודף נחיתה
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            העלה 4 שירים גמורים מהמחשב, נתח את סטטיסטיקת העמודים שלך וקבל דף
            נחיתה מותאם לקהל היעד
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/studio/sketch"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 px-4 py-2 text-xs font-extrabold text-amber-200 transition"
          >
            <span>מלחין סקיצות ממלל 🎹</span>
          </Link>
          <Link
            href="/studio/makeover"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/40 bg-purple-600/20 hover:bg-purple-600/30 px-4 py-2 text-xs font-extrabold text-purple-200 transition"
          >
            <span>Mix &amp; Melody Makeover AI ✨</span>
          </Link>
        </div>
      </header>

      {/* סרגל שלבים קומפקטי למובייל בלבד */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900 p-1.5 md:hidden sticky top-16 z-20 shadow-xl">
        {[
          { step: 1, label: "1. שירים" },
          { step: 2, label: "2. יועץ AI" },
          { step: 3, label: "3. עיצוב ופרסום" },
        ].map((item) => (
          <button
            key={item.step}
            type="button"
            onClick={() => {
              setMobileStep(item.step as 1 | 2 | 3);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`py-2.5 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              mobileStep === item.step
                ? "bg-emerald-500 text-zinc-950 shadow"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* שלב 1: פרטי הפרויקט ו-4 שירים */}
      <section
        className={`space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl sm:p-6 ${
          mobileStep === 1 ? "block" : "hidden md:block"
        }`}
      >
        <h2 className="text-lg font-bold text-white">
          1. פרטי הפרויקט ו-4 שירים גמורים
        </h2>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300">
            שם הפרויקט / האלבום / הקמפיין
          </label>
          <input
            value={campaignTitle}
            onChange={(e) => setCampaignTitle(e.target.value)}
            placeholder="לדוגמה: EP קיץ 2026 – בחירת הקהל"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {tracks.map((track, idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4"
            >
              <p className="text-sm font-bold text-emerald-400">
                שיר #{idx + 1}
              </p>
              <input
                value={track.title}
                onChange={(e) => updateTrack(idx, "title", e.target.value)}
                placeholder="שם השיר"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
              />
              <select
                value={track.genre}
                onChange={(e) => updateTrack(idx, "genre", e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 focus:border-emerald-500 focus:outline-none"
              >
                <option value="פופ / מיינסטרים">פופ / מיינסטרים</option>
                <option value="היפ-הופ / טראפ">היפ-הופ / טראפ</option>
                <option value="אלקטרוני / דאנס">אלקטרוני / דאנס</option>
                <option value="אקוסטי / בלדה">אקוסטי / בלדה</option>
                <option value="רוק / אינדי">רוק / אינדי</option>
                <option value="ים-תיכוני">ים-תיכוני</option>
              </select>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-purple-500/50 bg-purple-500/10 px-3 py-2.5 text-xs font-semibold text-purple-300 transition hover:bg-purple-500/20">
                <span>
                  {uploadingIndex === idx
                    ? "מעלה קובץ אודיו..."
                    : track.audio_url
                      ? "קובץ הועלה בהצלחה ✓ (לחץ להחלפה)"
                      : "בחר קובץ MP3 / WAV מהמחשב 📁"}
                </span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) =>
                    void handleAudioFileUpload(idx, e.target.files?.[0])
                  }
                />
              </label>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  dir="ltr"
                  value={track.spotify_url}
                  onChange={(e) =>
                    updateTrack(idx, "spotify_url", e.target.value)
                  }
                  placeholder="קישור Spotify"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
                />
                <input
                  dir="ltr"
                  value={track.youtube_url}
                  onChange={(e) =>
                    updateTrack(idx, "youtube_url", e.target.value)
                  }
                  placeholder="קישור YouTube"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-2 md:hidden">
          <button
            type="button"
            onClick={() => {
              setMobileStep(2);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-zinc-950 cursor-pointer"
          >
            <span>המשך לשלב 2: יועץ AI</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
      {/* שלב 2: סטטיסטיקה וייעוץ קהל יעד AI */}
      <div
        className={`space-y-4 ${
          mobileStep === 2 ? "block" : "hidden md:block"
        }`}
      >
        <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl sm:p-6">
          <h2 className="text-lg font-bold text-white">
            2. נתוני סטטיסטיקה וייעוץ קהל יעד AI
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <span className="text-xs text-zinc-400">
                הפלטפורמה החזקה ביותר שלך
              </span>
              <select
                value={pageStats.topPlatform}
                onChange={(e) =>
                  setPageStats({ ...pageStats, topPlatform: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              >
                <option value="instagram">Instagram</option>
                <option value="tiktok">TikTok</option>
                <option value="spotify">Spotify</option>
                <option value="youtube">YouTube</option>
              </select>
            </div>
            <div>
              <span className="text-xs text-zinc-400">
                מאזינים חודשיים / עוקבים
              </span>
              <input
                value={pageStats.monthlyListeners}
                onChange={(e) =>
                  setPageStats({
                    ...pageStats,
                    monthlyListeners: e.target.value,
                  })
                }
                placeholder="לדוגמה: 12,500"
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-600"
              />
            </div>
            <div>
              <span className="text-xs text-zinc-400">
                תובנות קהל קיימות (אופציונלי)
              </span>
              <input
                value={pageStats.topAudienceNotes}
                onChange={(e) =>
                  setPageStats({
                    ...pageStats,
                    topAudienceNotes: e.target.value,
                  })
                }
                placeholder="לדוגמה: קהל מתל אביב וחיפה"
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-600"
              />
            </div>
          </div>

          {aiEnabled && (
            <button
              type="button"
              onClick={generateAudienceAdvice}
              className="w-full rounded-xl bg-purple-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-purple-500/20 transition hover:bg-purple-500 sm:w-auto cursor-pointer"
            >
              נתח סטטיסטיקה וקבל ייעוץ קהל יעד ✨
            </button>
          )}
        </section>

        {report && (
          <section className="space-y-4 rounded-2xl border border-purple-500/40 bg-purple-950/20 p-5 shadow-xl sm:p-6">
            <h3 className="text-base font-bold text-purple-300">
              המלצות אסטרטגיה לקהל היעד
            </h3>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3.5">
                <p className="text-xs text-zinc-400">קהל יעד מרכזי</p>
                <p className="mt-1 font-semibold text-white">
                  {report.primaryAudience}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3.5">
                <p className="text-xs text-zinc-400">טווח גילאים מומלץ</p>
                <p className="mt-1 font-semibold text-white">
                  {report.ageRange}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3.5">
                <p className="text-xs text-zinc-400">ערוץ הפצה מוביל</p>
                <p className="mt-1 font-semibold text-emerald-400">
                  {report.bestPlatform}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3.5">
                <p className="text-xs text-zinc-400">השיר המומלץ להובלה</p>
                <p className="mt-1 font-semibold text-emerald-400">
                  {report.recommendedLeadTrack}
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-4 text-sm">
              <p className="text-xs text-zinc-400">
                זווית שיווקית וכותרת מומלצת לדף הנחיתה
              </p>
              <p className="mt-1 font-bold text-white">
                {report.landingHeadline}
              </p>
              <p className="mt-1 text-zinc-300">{report.marketingAngle}</p>
            </div>
          </section>
        )}

        <div className="flex justify-between pt-1 md:hidden">
          <button
            type="button"
            onClick={() => setMobileStep(1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-4 py-2 text-xs font-bold text-zinc-300 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>חזור לשירים</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileStep(3);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-extrabold text-zinc-950 cursor-pointer"
          >
            <span>המשך לשלב 3: עיצוב</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* שלב 3: עיצוב ויצירת דף נחיתה */}
      <section
        className={`space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl sm:p-6 ${
          mobileStep === 3 ? "block" : "hidden md:block"
        }`}
      >
        <h2 className="text-lg font-bold text-white">
          3. עיצוב ויצירת דף נחיתה לאמן
        </h2>
        <div className="grid grid-cols-1 gap-2.5 text-sm sm:flex sm:flex-wrap">
          {(["dark", "modern", "warm"] as const).map((theme) => (
            <button
              key={theme}
              type="button"
              onClick={() => setLandingTheme(theme)}
              className={`rounded-xl px-4 py-2.5 font-medium transition cursor-pointer ${
                landingTheme === theme
                  ? "bg-emerald-500 font-bold text-zinc-950 shadow-md shadow-emerald-500/20"
                  : "border border-zinc-800 bg-zinc-950 text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              {theme === "dark" && "עיצוב סטודיו כהה (מומלץ)"}
              {theme === "modern" && "עיצוב נקי ומודרני"}
              {theme === "warm" && "עיצוב חם ואקוסטי"}
            </button>
          ))}
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
            {errorMsg}
          </p>
        )}

        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
          <p className="text-xs font-bold text-purple-400">
            חיבור פיקסלים לקמפיינים ממומנים (אופציונלי) 🎯
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="text-xs text-zinc-400">
                Meta Pixel ID (Facebook / Instagram)
              </span>
              <input
                dir="ltr"
                value={metaPixelId}
                onChange={(e) => setMetaPixelId(e.target.value)}
                placeholder="לדוגמה: 123456789012345"
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <span className="text-xs text-zinc-400">TikTok Pixel ID</span>
              <input
                dir="ltr"
                value={tiktokPixelId}
                onChange={(e) => setTiktokPixelId(e.target.value)}
                placeholder="לדוגמה: C123ABC456DEF"
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => setMobileStep(2)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-800 px-4 py-3 text-xs font-bold text-zinc-300 md:hidden cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>חזור לשלב 2</span>
          </button>
          <button
            type="button"
            disabled={publishing || uploadingIndex !== null}
            onClick={() => void handlePublishLanding()}
            className="w-full rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-extrabold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50 sm:w-auto cursor-pointer"
          >
            {publishing
              ? "מקים דף נחיתה..."
              : "צור דף נחיתה ועבור לחדר המצב 🚀"}
          </button>
        </div>
      </section>
    </main>
  );
}
