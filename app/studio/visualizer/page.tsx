"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import VisualizerStudio from "@/components/VisualizerStudio";

function VisualizerStudioLoader() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [defaultArtist, setDefaultArtist] = useState("");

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

      const [{ data: artist }, { data: profile }] = await Promise.all([
        supabase.from("artists").select("artist_name").limit(1).maybeSingle(),
        supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle(),
      ]);

      if (!active) return;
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

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-3xl border border-zinc-800 bg-zinc-900/70 py-16 text-sm text-zinc-400">
        <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
        <span>טוען את סטודיו העטיפות והוויזואליזר...</span>
      </div>
    );
  }

  return (
    <VisualizerStudio
      initialTitle={paramTitle}
      initialArtist={defaultArtist}
      initialBpm={paramBpm}
      initialKey={paramKey}
    />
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
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            סטודיו עטיפות סינגל וויזואליזר AI
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            צור קונספטים ויזואליים עם Gemini, סנכרן גלי קול לאודיו בזמן אמת וייצא
            עטיפת PNG או קליפ WebM לרשתות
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
