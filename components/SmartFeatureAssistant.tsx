"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FEATURE_GUIDES,
  FeatureGuideInfo,
  PlanLevel,
  hasFeatureAccess,
  normalizePlan,
} from "@/lib/featureGuides";
import { supabase } from "@/lib/supabase";
import { Sparkles, HelpCircle, X, Lock, Crown, Lightbulb } from "lucide-react";

const GUIDE_EVENT_NAME = "pulse:open-feature-guide";

export function openFeatureGuide(featureId: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(GUIDE_EVENT_NAME, { detail: featureId }),
    );
  }
}

export function FeatureHelpButton({ featureId }: { featureId: string }) {
  return (
    <button
      type="button"
      onClick={() => openFeatureGuide(featureId)}
      title="איך הכלי הזה עובד? (מדריך AI מהיר)"
      className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300 transition cursor-pointer"
    >
      <HelpCircle className="w-3.5 h-3.5" />
      <span>איך זה עובד?</span>
    </button>
  );
}

export function SmartFeatureAssistant() {
  const [activeGuide, setActiveGuide] = useState<FeatureGuideInfo | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      const guide = FEATURE_GUIDES[custom.detail];
      if (guide) {
        setActiveGuide(guide);
      }
    };
    window.addEventListener(GUIDE_EVENT_NAME, handler);
    return () => window.removeEventListener(GUIDE_EVENT_NAME, handler);
  }, []);

  if (!activeGuide) return null;

  return (
    <div
      dir="rtl"
      className="fixed bottom-28 right-4 z-[9998] w-[320px] sm:w-[360px] rounded-3xl border border-emerald-500/40 bg-zinc-950/95 backdrop-blur-xl p-4 shadow-2xl shadow-emerald-500/15"
    >
      <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-emerald-400 block">
              מדריך חכם AI • לא מפריע לעבודה
            </span>
            <h4 className="text-sm font-black text-white">
              {activeGuide.title}
            </h4>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveGuide(null)}
          className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 space-y-2.5 text-xs leading-relaxed">
        <p className="text-zinc-300">{activeGuide.summary}</p>

        <div className="space-y-1.5 bg-zinc-900/80 rounded-2xl p-3 border border-zinc-800">
          <span className="text-[11px] font-extrabold text-white block">
            איך משתמשים ב-3 צעדים:
          </span>
          {activeGuide.steps.map((step, i) => (
            <div key={i} className="flex items-start gap-2 text-zinc-300">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-black text-emerald-400 mt-0.5">
                {i + 1}
              </span>
              <span>{step}</span>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-500/30 p-2.5 text-amber-200 text-[11px]">
          <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>{activeGuide.aiProTip}</span>
        </div>

        <div className="flex items-center justify-between pt-1 text-[11px]">
          <span className="text-zinc-400">
            זמין ב: {activeGuide.planLabelHe}
          </span>
          <button
            type="button"
            onClick={() => setActiveGuide(null)}
            className="text-emerald-400 font-bold hover:underline cursor-pointer"
          >
            הבנתי, תודה ✓
          </button>
        </div>
      </div>
    </div>
  );
}
export function FeaturePlanGate({
  featureId,
  children,
}: {
  featureId: string;
  children: React.ReactNode;
}) {
  const [userPlan, setUserPlan] = useState<PlanLevel>("starter");
  const [loading, setLoading] = useState(true);

  const guide = FEATURE_GUIDES[featureId];

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) {
        setUserPlan("starter");
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("plan_tier, plan, role")
        .eq("id", user.id)
        .maybeSingle();

      const isAdmin =
        profile?.role === "admin" || user.email === "amirancohen78@gmail.com";
      const raw = profile?.plan_tier || profile?.plan || "starter";
      setUserPlan(normalizePlan(raw, isAdmin));
      setLoading(false);
    });
  }, []);

  if (loading || !guide) return <>{children}</>;

  if (hasFeatureAccess(userPlan, guide.minPlan)) {
    return <>{children}</>;
  }

  return (
    <div
      dir="rtl"
      className="rounded-3xl border border-amber-500/30 bg-zinc-900/90 p-5 text-center space-y-3"
    >
      <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-extrabold text-amber-300">
        <Lock className="w-3.5 h-3.5" />
        <span>זמין החל מ{guide.planLabelHe}</span>
      </div>
      <h3 className="text-base font-black text-white">{guide.title}</h3>
      <p className="text-xs text-zinc-300 max-w-md mx-auto leading-relaxed">
        {guide.summary}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => openFeatureGuide(featureId)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
          <span>קרא מדריך AI על הכלי</span>
        </button>
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-purple-600 to-emerald-500 px-4 py-2 text-xs font-black text-zinc-950 hover:opacity-90"
        >
          <Crown className="w-3.5 h-3.5" />
          <span>שדרג מסלול עכשיו</span>
        </Link>
      </div>
    </div>
  );
}
