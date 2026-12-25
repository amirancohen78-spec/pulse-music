"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Link2,
  CheckCircle2,
  Copy,
  Check,
  Video,
  Radio,
  TrendingUp,
  Loader2,
  Music2,
} from "lucide-react";

interface AIReleaseDoctorProps {
  artistName: string;
  defaultLyrics?: string;
}

interface DoctorReport {
  platformLabel: string;
  trackTitle: string;
  coverUrl: string;
  score: number;
  headlineTip: string;
  algorithmUpgrade: string;
  bestHookLine: string;
  videoIdeas: string[];
  radioPitch: string;
}

export const AIReleaseDoctor: React.FC<AIReleaseDoctorProps> = ({
  artistName,
  defaultLyrics = "",
}) => {
  const [mediaUrl, setMediaUrl] = useState("");
  const [lyrics, setLyrics] = useState(defaultLyrics);
  const [analyzing, setAnalyzing] = useState(false);
  const [report, setReport] = useState<DoctorReport | null>(null);
  const [copiedPitch, setCopiedPitch] = useState(false);

  const buildSmartReport = (
    platform: string,
    platformLabel: string,
    title: string,
    coverUrl: string,
    rawLyrics: string,
  ): DoctorReport => {
    const lines = rawLyrics
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 4);

    const bestHookLine =
      lines[1] || lines[0] || `הרגע הזה בשיר "${title}" שאי אפשר להפסיק לזמזם`;

    let score = 74;
    if (coverUrl) score += 8;
    if (lines.length >= 4) score += 10;
    if (title.length >= 3) score += 4;

    const platformAdvice: Record<
      string,
      { headlineTip: string; algorithmUpgrade: string }
    > = {
      youtube: {
        headlineTip:
          "ביוטיוב, 3 השניות הראשונות של הקליפ והכותרת קובעות את אחוז הלחיצות (CTR).",
        algorithmUpgrade: `שנה את כותרת הסרטון ל: "${artistName} - ${title} (קליפ רשמי | Official Audio)" והוסף בתיאור קישור ישיר לעמוד ה-Pulse שלך בשורה הראשונה.`,
      },
      spotify: {
        headlineTip:
          "בספוטיפיי, האלגוריתם מקדם שירים לפי אחוז שמירה (Save Rate) והאזנה מעל 30 שניות.",
        algorithmUpgrade: `חתוך קטע Hook של 15 שניות מהפזמון והעלה אותו כ-Canvas בספוטיפיי וכנגן הצצה בעמוד האמן שלך.`,
      },
      soundcloud: {
        headlineTip:
          "ב-SoundCloud, תגובות בנקודות זמן ספציפיות בשיר מקפיצות את החשיפה בפיד.",
        algorithmUpgrade: `שתף קישור ישיר לנקודת השיא (הפזמון) ובקש מהמעריצים להגיב ברגע המדויק שבו הביט נכנס.`,
      },
      tiktok: {
        headlineTip:
          "בטיקטוק, סאונד שמאפשר לצופים להזדהות איתו ב-POV אישי מתפוצץ מהר יותר.",
        algorithmUpgrade: `השתמש בשורת ההוק "${bestHookLine}" כטקסט על המסך (On-Screen Hook) ב-2 השניות הראשונות של הסרטון.`,
      },
      apple_music: {
        headlineTip:
          "באפל מיוזיק, סנכרון מילות השיר בזמן אמת (Time-Synced Lyrics) מגדיל משמעותית את זמן ההאזנה.",
        algorithmUpgrade: `ודא שמילות השיר מוזנות במלואן דרך המפיץ שלך והדגש את הפזמון בכרטיס השיתוף לסטורי.`,
      },
    };

    const selected = platformAdvice[platform] || platformAdvice.spotify;

    return {
      platformLabel,
      trackTitle: title,
      coverUrl,
      score: Math.min(score, 98),
      headlineTip: selected.headlineTip,
      algorithmUpgrade: selected.algorithmUpgrade,
      bestHookLine,
      videoIdeas: [
        `סרטון POV באוטו או באולפן: כתוב על המסך "${bestHookLine}" בדיוק כשהפזמון נכנס.`,
        `מאחורי הקלעים (15 שניות): הסבר קצר למצלמה על הרגע שגרם לך לכתוב את "${title}".`,
        `אתגר תגובות: העלה את קטע ה-Hook ושאל את הקהל "למי הייתם מקדישים את השורה הזאת?".`,
      ],
      radioPitch: `היי! כאן ${artistName}.\nשמח לשתף אתכם בשיר שלי "${title}" שכבר זמין ב-${platformLabel} ובכל הפלטפורמות.\nמדובר בהפקה עדכנית שנוגעת ישר בלב, עם פזמון שנשאר בראש מהאזנה ראשונה.\nמוזמנים להאזין, להוסיף לפלייליסט ולשתף אצלכם בשידור! 🎶`,
    };
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaUrl.trim()) return;
    setAnalyzing(true);
    setReport(null);

    try {
      const res = await fetch("/api/smart-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: mediaUrl.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "לא הצלחנו לנתח את הקישור");
      } else {
        const generated = buildSmartReport(
          data.platform,
          data.platformLabel,
          data.title || "השיר שלך",
          data.thumbnail_url || "",
          lyrics,
        );
        setReport(generated);
      }
    } catch {
      alert("שגיאה בחיבור לשרת הניתוח");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCopyPitch = () => {
    if (!report) return;
    navigator.clipboard.writeText(report.radioPitch);
    setCopiedPitch(true);
    setTimeout(() => setCopiedPitch(false), 2500);
  };
  return (
    <div
      dir="rtl"
      className="p-6 rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-purple-950/30 border border-purple-500/30 shadow-2xl space-y-5 text-right"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Release Doctor • מנתח שירים קיימים</span>
          </span>
          <h3 className="text-xl font-extrabold text-white">
            בדיקה ושיפור שירים קיימים מכל פלטפורמה
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            הדבק קישור מ-YouTube, Spotify, SoundCloud, TikTok או Apple Music
            וקבל תוכנית שיפור מיידית
          </p>
        </div>
      </div>

      <form onSubmit={handleAnalyze} className="space-y-3">
        <div>
          <label className="block text-xs font-bold text-zinc-300 mb-1.5">
            קישור לשיר (YouTube / Spotify / SoundCloud / TikTok / Apple Music)
          </label>
          <div className="relative">
            <Link2 className="w-4 h-4 text-zinc-500 absolute right-3.5 top-3" />
            <input
              type="url"
              required
              dir="ltr"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="https://youtube.com... או https://spotify.com..."
              className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-zinc-300 mb-1.5">
            מילות השיר או הפזמון (אופציונלי — לחילוץ שורת הוק ורעיונות לסטורי)
          </label>
          <textarea
            rows={3}
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            placeholder="הדבק כאן את מילות הפזמון כדי שה-AI יאתר את השורה הכי חזקה..."
            className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-purple-500"
          />
        </div>

        <button
          type="submit"
          disabled={analyzing}
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-2 transition shadow-lg cursor-pointer disabled:opacity-50"
        >
          {analyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>מנתח את השיר והפלטפורמה...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>נתח שיר והפק המלצות לשיפור</span>
            </>
          )}
        </button>
      </form>

      {report && (
        <div className="pt-4 border-t border-zinc-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
            <div className="flex items-center gap-3.5">
              {report.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={report.coverUrl}
                  alt={report.trackTitle}
                  className="w-16 h-16 rounded-xl object-cover border border-zinc-700 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center shrink-0">
                  <Music2 className="w-7 h-7 text-purple-300" />
                </div>
              )}

              <div>
                <span className="text-[11px] font-bold text-purple-300 bg-purple-500/15 px-2 py-0.5 rounded-full">
                  זוהה מ-{report.platformLabel}
                </span>
                <h4 className="text-base font-extrabold text-white mt-1">
                  {report.trackTitle}
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {report.headlineTip}
                </p>
              </div>
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-zinc-900 border border-purple-500/40 text-center shrink-0">
              <span className="block text-[10px] text-zinc-400">
                ציון מוכנות הפצה
              </span>
              <span className="text-2xl font-black text-purple-400 tabular-nums">
                {report.score}/100
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                <TrendingUp className="w-4 h-4" />
                <span>שיפור מיידי ל-{report.platformLabel}</span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {report.algorithmUpgrade}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>שורת ההוק (Hook) המומלצת לסטורי</span>
              </div>
              <p className="text-xs font-bold text-white leading-relaxed">
                &ldquo;{report.bestHookLine}&rdquo;
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-purple-300">
              <Video className="w-4 h-4" />
              <span>3 רעיונות לסרטוני TikTok / Reels / Shorts</span>
            </div>
            <ul className="space-y-1.5 text-xs text-zinc-300 list-disc pr-4">
              {report.videoIdeas.map((idea, idx) => (
                <li key={idx} className="leading-relaxed">
                  {idea}
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-400">
                <Radio className="w-4 h-4" />
                <span>טקסט פיץ׳ מוכן לשליחה לעורכי פלייליסטים ורדיו</span>
              </div>
              <button
                type="button"
                onClick={handleCopyPitch}
                className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
              >
                {copiedPitch ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>הועתק!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>העתק טקסט</span>
                  </>
                )}
              </button>
            </div>
            <pre className="text-xs text-zinc-300 whitespace-pre-wrap font-sans bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80 leading-relaxed">
              {report.radioPitch}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
