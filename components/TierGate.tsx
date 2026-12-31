"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Crown, Lock, Sparkles, ArrowLeft, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

export type SubscriptionTier = "free" | "plus" | "pro";

interface TierGateProps {
  requiredTier: "plus" | "pro";
  featureName: string;
  featureDescription: string;
  allowPreview?: boolean;
  children: React.ReactNode;
}

const TIER_RANK: Record<SubscriptionTier, number> = {
  free: 0,
  plus: 1,
  pro: 2,
};

function normalizeTier(raw: string | null | undefined): SubscriptionTier {
  const val = (raw || "free").toLowerCase().trim();
  if (val === "pro") return "pro";
  if (val === "plus" || val === "intermediate" || val === "mid") return "plus";
  return "free";
}

export function TierGate({
  requiredTier,
  featureName,
  featureDescription,
  allowPreview = true,
  children,
}: TierGateProps) {
  const [loading, setLoading] = useState(true);
  const [userTier, setUserTier] = useState<SubscriptionTier>("free");
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkTier() {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;

      if (!user) {
        if (active) {
          setUserTier("free");
          setLoading(false);
        }
        return;
      }

      if (user.email === "amirancohen78@gmail.com") {
        if (active) {
          setIsAdmin(true);
          setUserTier("pro");
          setLoading(false);
        }
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("plan_tier, role")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;

      if (profile?.role === "admin") {
        setIsAdmin(true);
        setUserTier("pro");
      } else {
        setUserTier(normalizeTier(profile?.plan_tier));
      }
      setLoading(false);
    }

    void checkTier();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div
        dir="rtl"
        className="flex min-h-[30vh] items-center justify-center p-6"
      >
        <div className="inline-flex items-center gap-2.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-5 py-2.5 text-xs font-bold text-zinc-300">
          <Sparkles className="h-4 w-4 animate-spin text-purple-400" />
          <span>מאמת הרשאות מנוי...</span>
        </div>
      </div>
    );
  }

  const hasAccess = isAdmin || TIER_RANK[userTier] >= TIER_RANK[requiredTier];

  if (hasAccess) {
    return <>{children}</>;
  }

  const isPlusUpgradingToPro = userTier === "plus" && requiredTier === "pro";
  const targetLabel =
    requiredTier === "pro" ? "PRO (79 ₪/חודש)" : "ביניים Plus (39 ₪/חודש)";
  const upgradePriceText = isPlusUpgradingToPro
    ? "שדרוג ל-PRO בהפרש של 40 ₪ בלבד"
    : `שדרג כאן למסלול ${targetLabel}`;

  if (allowPreview) {
    return (
      <div dir="rtl" className="relative space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-purple-500/35 bg-gradient-to-l from-purple-950/70 via-zinc-900 to-zinc-950 p-5 shadow-xl">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-0.5 text-[11px] font-bold text-amber-300">
              <Lock className="h-3 w-3" />
              <span>מצב תצוגה מקדימה · דרוש מסלול {targetLabel}</span>
            </div>
            <h3 className="text-base font-black text-white sm:text-lg">
              {featureName}
            </h3>
            <p className="text-xs text-zinc-300 sm:text-sm">
              {featureDescription}
            </p>
          </div>

          <Link
            href={`/settings?upgrade=${requiredTier}`}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-purple-600 to-emerald-500 px-5 py-2.5 text-xs font-black text-white shadow-lg shadow-purple-500/25 transition hover:opacity-95 sm:text-sm"
          >
            <Crown className="h-4 w-4" />
            <span>{upgradePriceText}</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative rounded-3xl border border-zinc-800/80">
          <div className="pointer-events-none select-none opacity-65">
            {children}
          </div>
          <div className="absolute inset-0 flex items-end justify-center rounded-3xl bg-gradient-to-t from-zinc-950/90 via-zinc-950/20 to-transparent p-6">
            <Link
              href={`/settings?upgrade=${requiredTier}`}
              className="inline-flex items-center gap-2 rounded-full border border-purple-400/40 bg-zinc-950/90 px-6 py-3 text-xs font-black text-white shadow-2xl backdrop-blur-md transition hover:border-emerald-400 sm:text-sm"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>לפתיחת הכלי המלא — שדרג כאן</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="mx-auto max-w-3xl px-4 py-12">
      <div className="rounded-3xl border border-purple-500/30 bg-zinc-950 p-8 text-center shadow-2xl">
        <Crown className="mx-auto mb-4 h-10 w-10 text-purple-400" />
        <h2 className="text-2xl font-black text-white">{featureName}</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-zinc-300">
          {featureDescription}
        </p>
        <Link
          href={`/settings?upgrade=${requiredTier}`}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-purple-600 to-emerald-500 px-6 py-3 text-sm font-black text-white"
        >
          <span>{upgradePriceText}</span>
        </Link>
      </div>
    </div>
  );
}
