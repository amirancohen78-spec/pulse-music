"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import MixMelodyMakeoverStudio from "@/components/MixMelodyMakeoverStudio";
import { ProStudioGate } from "@/components/ProStudioGate";

export default function MixMelodyMakeoverPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [artistId, setArtistId] = useState<string | null>(null);
  const [artistName, setArtistName] = useState<string>("");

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
        supabase
          .from("artists")
          .select("id, artist_name")
          .limit(1)
          .maybeSingle(),
        supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle(),
      ]);

      if (!active) return;
      setArtistId(artist?.id ?? null);
      setArtistName(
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
  }, [router]);

  return (
    <main
      dir="rtl"
      className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 pb-28"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 hover:text-emerald-400 transition mb-2"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>חזרה לסטודיו (4 שירים)</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            מעבדת Mix &amp; Melody Makeover AI
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            העלה שיר או Stems, בחר כיוון הפקתי, ובדוק גרסת Makeover בהשוואת A/B
            מיידית
          </p>
        </div>

        <Link
          href="/dashboard"
          className="rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-4 py-2 text-xs font-bold text-zinc-200 transition"
        >
          דשבורד אמן
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-3xl border border-zinc-800 bg-zinc-900/70 py-16 text-sm text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
          <span>טוען את האולפן...</span>
        </div>
      ) : (
        <ProStudioGate
          featureName="מעבדת Mix & Melody Makeover AI"
          featureDescription="ניתוח אודיו חכם, שיפור מיקס בזמן אמת, רעיונות למלודיה וייצוא קבצי אולפן WAV באיכות 24-bit זמינים למנויי PULSE PRO."
        >
          <MixMelodyMakeoverStudio
            artistId={artistId}
            artistName={artistName}
          />
        </ProStudioGate>
      )}
    </main>
  );
}
