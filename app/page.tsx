"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Disc3,
  Headphones,
  LayoutDashboard,
  Music2,
  Play,
  Radio,
  Share2,
  Sparkles,
  Zap,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const WAVE_HEIGHTS = Array.of(
  35,
  65,
  90,
  50,
  80,
  100,
  70,
  45,
  85,
  60,
  95,
  40,
  75,
  55,
  88,
  62,
  48,
  82,
  68,
  42,
);

export default function HomePage() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [displayName, setDisplayName] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (user) {
        setIsLoggedIn(true);
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle();

        if (active) {
          setDisplayName(
            profile?.full_name?.trim() ||
              user.email?.split("@")[0] ||
              "אמן מחובר",
          );
        }
      } else {
        setIsLoggedIn(false);
      }
    }

    void checkAuth();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main
      dir="rtl"
      className="relative min-h-screen overflow-hidden bg-zinc-950 text-white"
    >
      {/* הילות אור רכות (Radial Gradients) */}
      <div className="pointer-events-none absolute -top-32 right-1/4 h-96 w-96 rounded-full bg-purple-600/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 left-10 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* עמודת תוכן וערך מרכזי */}
          <div className="space-y-6 text-right lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-4 py-1.5 text-xs font-bold text-purple-300 backdrop-blur-md">
              <Zap className="h-3.5 w-3.5 text-emerald-400" />
              <span>פלטפורמת הפקה, שיווק חכם וניטור בזמן אמת למוזיקאים</span>
            </div>

            <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              הפוך כל סקיצה והאזנה לקמפיין חי עם{" "}
              <span className="bg-gradient-to-l from-purple-400 via-pink-400 to-emerald-400 bg-clip-text text-transparent">
                Pulse Music
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              אולפן AI לכותבים ומפיקים, עמוד אמן דינמי (Smart Link), נגן הצצה
              אינטראקטיבי ומעקב המרות בזמן אמת — במערכת אחת מעוצבת.
            </p>

            {/* כפתורי פעולה לפי מצב התחברות */}
            <div className="pt-2">
              {isLoggedIn === null ? (
                <div className="h-12 w-48 animate-pulse rounded-full bg-zinc-900" />
              ) : isLoggedIn ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-l from-purple-600 to-emerald-500 px-7 py-3.5 text-sm font-black text-white shadow-xl shadow-purple-600/25 transition hover:opacity-95"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>כניסה לדשבורד ({displayName})</span>
                    <ArrowLeft className="h-4 w-4" />
                  </Link>

                  <Link
                    href="/studio"
                    className="inline-flex items-center gap-2 rounded-full border border-zinc-700/80 bg-zinc-900/80 px-6 py-3.5 text-sm font-bold text-zinc-200 backdrop-blur-md transition hover:border-emerald-400/50 hover:text-white"
                  >
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    <span>אולפן AI וסטודיו</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-l from-purple-600 to-emerald-500 px-8 py-4 text-base font-black text-white shadow-2xl shadow-purple-600/30 transition hover:scale-[1.02]"
                  >
                    <span>הצטרף עכשיו / התחבר</span>
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <p className="text-xs text-zinc-500">
                    פתיחת חשבון אמן בחינם תוך 30 שניות · גישה למסלולי Plus ו-PRO
                  </p>
                </div>
              )}
            </div>

            {/* 3 כרטיסיות Glassmorphism תמציתיות */}
            <div className="grid gap-3 pt-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4 backdrop-blur-md">
                <Sparkles className="mb-2 h-5 w-5 text-purple-400" />
                <h2 className="text-xs font-black text-white">
                  אולפן AI ליוצרים
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                  הלחנת סקיצות ממלל, מיקס ומאקאובר חכם וייצוא WAV.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4 backdrop-blur-md">
                <Share2 className="mb-2 h-5 w-5 text-emerald-400" />
                <h2 className="text-xs font-black text-white">
                  Smart Link חכם
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                  עמוד נחיתה מותאם לנייד עם נגן הצצה של 15 שניות.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4 backdrop-blur-md">
                <BarChart3 className="mb-2 h-5 w-5 text-pink-400" />
                <h2 className="text-xs font-black text-white">
                  אנליטיקה בזמן אמת
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                  מעקב האזנות, קליקים לפלטפורמות וחיבור לפיקסלים.
                </p>
              </div>
            </div>
          </div>
          {/* עמודת תצוגת מכשיר נייד מונפשת (Live Mobile Mockup) */}
          <div className="flex justify-center lg:col-span-5">
            <div className="relative w-full max-w-[310px] rounded-[2.6rem] border-[6px] border-zinc-800 bg-zinc-950 p-4 shadow-2xl shadow-purple-950/40">
              {/* מגרעת עליונה של נייד */}
              <div className="mx-auto mb-4 h-4 w-24 rounded-full bg-zinc-900" />

              {/* כרטיס עמוד אמן מדומה */}
              <div className="overflow-hidden rounded-3xl border border-zinc-800/90 bg-gradient-to-b from-purple-950/60 via-zinc-900 to-zinc-950 p-4">
                <div className="flex items-center justify-between text-[10px] font-bold text-emerald-400">
                  <span className="inline-flex items-center gap-1">
                    <Radio className="h-3 w-3 animate-pulse" />
                    <span>LIVE SMART LINK</span>
                  </span>
                  <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-zinc-400">
                    118 BPM · Am
                  </span>
                </div>

                {/* עטיפת סינגל מדומה */}
                <div className="mt-3 flex aspect-square w-full flex-col items-center justify-center rounded-2xl border border-purple-500/25 bg-gradient-to-br from-purple-600/30 via-zinc-900 to-emerald-500/20 p-4 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-950/80 text-purple-300 shadow-lg">
                    <Disc3
                      className="h-8 w-8 animate-spin"
                      style={{ animationDuration: "8s" }}
                    />
                  </div>
                  <p className="mt-3 text-sm font-black text-white">
                    לילה בתל אביב
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    סינגל בכורה · גרסת אולפן
                  </p>
                </div>

                {/* גלי קול מונפשים (Animated Audio Waveform) */}
                <div className="mt-4 rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </div>
                    <div
                      className="flex h-8 flex-1 items-end justify-between gap-1"
                      dir="ltr"
                    >
                      {WAVE_HEIGHTS.map((h, idx) => (
                        <span
                          key={idx}
                          className="w-1 rounded-full bg-gradient-to-t from-purple-500 to-emerald-400 animate-pulse"
                          style={{
                            height: `${h}%`,
                            animationDelay: `${idx * 90}ms`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* כפתורי פלטפורמות מדומים */}
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-bold text-zinc-200">
                    <span className="inline-flex items-center gap-2">
                      <Headphones className="h-3.5 w-3.5 text-emerald-400" />
                      <span>האזנה ב-Spotify</span>
                    </span>
                    <span className="text-[10px] text-emerald-400">פתח</span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-bold text-zinc-200">
                    <span className="inline-flex items-center gap-2">
                      <Music2 className="h-3.5 w-3.5 text-purple-400" />
                      <span>Apple Music</span>
                    </span>
                    <span className="text-[10px] text-purple-300">פתח</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
