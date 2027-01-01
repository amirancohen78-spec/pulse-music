"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Image as ImageIcon,
  Loader2,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import VisualizerStudio from "@/components/VisualizerStudio";
import { TierGate } from "@/components/TierGate";

const PLUS_FREE_COVERS_LIMIT = 3;

function VisualizerStudioLoader() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [defaultArtist, setDefaultArtist] = useState("");
  const [planTier, setPlanTier] = useState<"free" | "plus" | "pro">("free");
  const [coversUsed, setCoversUsed] = useState<number>(0);
  const [isAdmin, setIsAdmin] = useState(false);

  const paramTitle = searchParams.get("title") || "";
  const paramArtist = searchParams.get("artist") || "";
  const paramBpm = searchParams.get("bpm") || "";
  const paramKey = searchParams.get("key") || "";

  useEffect(() => {
    let active = true;
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;
      if (!user) {
        router.push("/login");
        return;
      }

      setUserId(user.id);

      const [{ data: artist }, { data: profile }] = await Promise.all([
        supabase
          .from("artists")
          .select("artist_name")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle(),
        supabase
          .from("profiles")
          .select("full_name, plan_tier, plan, role, ai_covers_used")
          .eq("id", user.id)
          .maybeSingle(),
      ]);

      if (!active) return;

      const ownerOrAdmin =
        user.email === "amirancohen78@gmail.com" || profile?.role === "admin";
      setIsAdmin(ownerOrAdmin);

      const rawTier = (
        profile?.plan_tier ||
        profile?.plan ||
        "free"
      ).toLowerCase();
      if (ownerOrAdmin || rawTier === "pro") {
        setPlanTier("pro");
      } else if (rawTier === "plus") {
        setPlanTier("plus");
      } else {
        setPlanTier("free");
      }

      setCoversUsed(Number(profile?.ai_covers_used || 0));
      setDefaultArtist(
        paramArtist ||
          artist?.artist_name ||
          profile?.full_name ||
          user.email?.split("@")[0] ||
          "",
      );
      setLoading(false);
    }

    void init();
    return () => {
      active = false;
    };
  }, [paramArtist, router]);

  async function handleRecordCoverUsage() {
    if (!userId || isAdmin || planTier !== "plus") return;
    const nextCount = coversUsed + 1;
    setCoversUsed(nextCount);
    await supabase
      .from("profiles")
      .update({ ai_covers_used: nextCount })
      .eq("id", userId);
  }
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-3xl border border-zinc-800 bg-zinc-900/70 py-16 text-sm text-zinc-400">
        <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
        <span>טוען את סטודיו העטיפות והוויזואליזר...</span>
      </div>
    );
  }

  const remainingPlusCovers = Math.max(0, PLUS_FREE_COVERS_LIMIT - coversUsed);
  const plusQuotaExceeded =
    !isAdmin && planTier === "plus" && remainingPlusCovers === 0;

  if (plusQuotaExceeded) {
    return (
      <TierGate
        requiredTier="pro"
        featureName="ניצלת את 3 עטיפות ה-AI הכלולות במסלול ביניים Plus"
        featureDescription="כדי להמשיך לייצר עטיפות אלבום ווויזואליזרים ללא הגבלה, ניתן לשדרג כעת ל-PULSE PRO בהפרש של 40 ₪ בלבד."
      >
        <VisualizerStudio
          initialTitle={paramTitle}
          initialArtist={defaultArtist}
          initialBpm={paramBpm}
          initialKey={paramKey}
        />
      </TierGate>
    );
  }

  return (
    <TierGate
      requiredTier="plus"
      featureName="סטודיו עטיפות סינגל וויזואליזר AI"
      featureDescription="יצירת עטיפות אלבום וקליפים קצרים לרשתות זמינה החל ממסלול ביניים Plus (39 ₪ — כולל 3 עטיפות בחינם) ובאופן בלתי מוגבל ב-PRO."
    >
      <div className="space-y-4">
        {!isAdmin && planTier === "plus" && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-300 font-bold">
              <ImageIcon className="h-4 w-4 text-emerald-400" />
              <span>
                מסלול ביניים Plus: נותרו לך {remainingPlusCovers} מתוך{" "}
                {PLUS_FREE_COVERS_LIMIT} עטיפות AI בחינם
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleRecordCoverUsage()}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-[11px] font-bold text-zinc-300 hover:text-white cursor-pointer"
              >
                סמן שימוש בעטיפה ({coversUsed}/{PLUS_FREE_COVERS_LIMIT})
              </button>
              <Link
                href="/settings?upgrade=pro"
                className="inline-flex items-center gap-1 rounded-full bg-purple-600 hover:bg-purple-500 px-3.5 py-1 text-[11px] font-black text-white transition"
              >
                <Crown className="h-3 w-3" />
                <span>שדרג ל-PRO בהפרש 40 ₪</span>
                <ArrowLeft className="h-3 w-3" />
              </Link>
            </div>
          </div>
        )}

        <VisualizerStudio
          initialTitle={paramTitle}
          initialArtist={defaultArtist}
          initialBpm={paramBpm}
          initialKey={paramKey}
        />
      </div>
    </TierGate>
  );
}

export default function VisualizerStudioPage() {
  return (
    <main
      dir="rtl"
      className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 pb-28"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/studio/makeover"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 hover:text-emerald-400 transition mb-2"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>חזרה ל-Mix &amp; Melody Makeover AI</span>
          </Link>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-3 py-0.5 text-[11px] font-bold text-purple-300 mb-1">
            <Sparkles className="h-3 w-3" />
            <span>AI COVER &amp; VISUALIZER</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            סטודיו עטיפות סינגל וויזואליזר AI
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            צור קונספטים ויזואליים עם Gemini, סנכרן גלי קול לאודיו בזמן אמת
            וייצא עטיפת PNG או קליפ WebM לרשתות
          </p>
        </div>

        <Link
          href="/dashboard"
          className="rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-4 py-2 text-xs font-bold text-zinc-200 transition whitespace-nowrap"
        >
          דשבורד אמן
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="flex items-center justify-center gap-2 rounded-3xl border border-zinc-800 bg-zinc-900/70 py-16 text-sm text-zinc-400">
            <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
            <span>טוען את הסטודיו...</span>
          </div>
        }
      >
        <VisualizerStudioLoader />
      </Suspense>
    </main>
  );
}
