"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Crown, Lock, Sparkles, ArrowRight } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface ProStudioGateProps {
  featureName: string;
  featureDescription: string;
  children: React.ReactNode;
}

export function ProStudioGate({
  featureName,
  featureDescription,
  children,
}: ProStudioGateProps) {
  const [status, setStatus] = useState<"loading" | "allowed" | "locked">(
    "loading",
  );

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;

      if (!user) {
        if (active) setStatus("locked");
        return;
      }

      if (user.email === "amirancohen78@gmail.com") {
        if (active) setStatus("allowed");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("plan_tier, role")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;

      const isAllowed =
        profile?.plan_tier === "pro" || profile?.role === "admin";
      setStatus(isAllowed ? "allowed" : "locked");
    }

    void checkAccess();
    return () => {
      active = false;
    };
  }, []);

  if (status === "loading") {
    return (
      <div
        dir="rtl"
        className="mx-auto flex min-h-[50vh] max-w-5xl items-center justify-center p-6"
      >
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 px-6 py-4 text-sm text-zinc-300">
          <Sparkles className="h-4 w-4 animate-spin text-purple-400" />
          <span>בודק הרשאות סטודיו PRO...</span>
        </div>
      </div>
    );
  }

  if (status === "locked") {
    return (
      <div dir="rtl" className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-b from-zinc-900 via-zinc-950 to-zinc-950 p-8 text-center shadow-2xl shadow-purple-950/30 sm:p-12">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-purple-400/30 bg-purple-500/15 text-purple-300">
            <Crown className="h-8 w-8" />
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
            <Lock className="h-3.5 w-3.5" />
            <span>כלי בלעדי למנויי PULSE PRO</span>
          </span>

          <h1 className="mt-4 text-2xl font-black text-white sm:text-3xl">
            {featureName}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            {featureDescription}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/settings"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-purple-600 to-emerald-500 px-6 py-3 text-sm font-black text-white shadow-lg shadow-purple-500/25 transition hover:opacity-95 sm:w-auto"
            >
              <Crown className="h-4 w-4" />
              <span>שדרג עכשיו לתוכנית PRO</span>
            </Link>

            <Link
              href="/studio"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm font-semibold text-zinc-300 transition hover:text-white sm:w-auto"
            >
              <ArrowRight className="h-4 w-4" />
              <span>חזרה לסטודיו הרגיל</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
