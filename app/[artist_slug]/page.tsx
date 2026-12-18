"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import CampaignTable, { CampaignStats } from "@/components/CampaignTable";
import PulseCard from "@/components/PulseCard";
import { Plus, ExternalLink, Loader2 } from "lucide-react";
import Link from "next/link";

interface Artist {
  id: string;
  artist_slug: string;
  artist_name: string;
  active_mode: "pulse" | "stats";
}

export default function DashboardPage() {
  const [artist, setArtist] = useState<Artist | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignStats[]>([]);
  const [pulseStats, setPulseStats] = useState({
    views24h: 0,
    hookPlays24h: 0,
    outbound24h: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [source, setSource] = useState("tiktok");
  const [hookLabel, setHookLabel] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function fetchDashboardData() {
      const { data: artistData } = await supabase
        .from("artists")
        .select("id, artist_slug, artist_name, active_mode")
        .limit(1)
        .single();

      if (!isMounted) return;

      if (!artistData) {
        setLoading(false);
        return;
      }

      setArtist(artistData as Artist);

      const { data: campaignsData } = await supabase
        .from("campaigns")
        .select("id, code, source, hook_label")
        .eq("artist_id", artistData.id)
        .order("created_at", { ascending: false });

      const { data: logsData } = await supabase
        .from("click_logs")
        .select("campaign_id, event_type, created_at")
        .eq("artist_id", artistData.id)
        .neq("device_bucket", "bot");

      if (!isMounted) return;

      const logs = logsData || [];
      const oneDayAgo = new Date(
        Date.now() - 24 * 60 * 60 * 1000,
      ).toISOString();

      const recentLogs = logs.filter((l) => l.created_at >= oneDayAgo);
      setPulseStats({
        views24h: recentLogs.filter((l) => l.event_type === "view").length,
        hookPlays24h: recentLogs.filter((l) => l.event_type === "play_hook")
          .length,
        outbound24h: recentLogs.filter((l) =>
          ["outbound_spotify", "outbound_other"].includes(l.event_type),
        ).length,
      });

      const formattedCampaigns: CampaignStats[] = (campaignsData || []).map(
        (c) => {
          const cLogs = logs.filter((l) => l.campaign_id === c.id);
          return {
            id: c.id,
            code: c.code,
            source: c.source,
            hook_label: c.hook_label,
            views: cLogs.filter((l) => l.event_type === "view").length,
            hookPlays: cLogs.filter((l) => l.event_type === "play_hook").length,
            outboundClicks: cLogs.filter((l) =>
              ["outbound_spotify", "outbound_other"].includes(l.event_type),
            ).length,
          };
        },
      );

      setCampaigns(formattedCampaigns);
      setLoading(false);
    }

    fetchDashboardData();

    return () => {
      isMounted = false;
    };
  }, [refreshTrigger]);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artist) return;
    setCreating(true);

    const randomCode = `${source}_${Math.random().toString(36).substring(2, 7)}`;
    const origin = typeof window !== "undefined" ? window.location.origin : "";

    const { error } = await supabase.from("campaigns").insert({
      artist_id: artist.id,
      code: randomCode,
      source,
      hook_label: hookLabel.trim() || null,
      target_url: `${origin}/${artist.artist_slug}`,
    });

    if (!error) {
      setHookLabel("");
      setRefreshTrigger((prev) => prev + 1);
    }
    setCreating(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (!artist) {
    return (
      <div
        className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center p-6 text-center"
        dir="rtl"
      >
        <h1 className="text-2xl font-bold mb-2">עדיין לא הוגדר פרופיל אמן</h1>
        <p className="text-zinc-400 text-sm max-w-md">
          הוסף רשומה ראשונה בטבלת{" "}
          <code className="text-emerald-400">artists</code> ב-Supabase כדי
          להתחיל לנהל קמפיינים.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 md:p-8" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold">
              {artist.artist_name} — דשבורד ניטור
            </h1>
            <p className="text-zinc-400 text-sm">
              מעקב קישורים וביצועי Hooks בזמן אמת
            </p>
          </div>
          <Link
            href={`/${artist.artist_slug}`}
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-medium transition"
          >
            <span>צפייה בעמוד האמן</span>
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>

        <PulseCard
          views24h={pulseStats.views24h}
          hookPlays24h={pulseStats.hookPlays24h}
          outboundClicks24h={pulseStats.outbound24h}
        />

        <form
          onSubmit={handleCreateCampaign}
          className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[140px]">
            <label className="block text-xs text-zinc-400 mb-1">
              פלטפורמה (מקור)
            </label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
            >
              <option value="tiktok">TikTok</option>
              <option value="reels">Instagram Reels</option>
              <option value="youtube">YouTube Shorts</option>
              <option value="bio">קישור בביו (Bio)</option>
              <option value="other">אחר</option>
            </select>
          </div>

          <div className="flex-[2] min-w-[200px]">
            <label className="block text-xs text-zinc-400 mb-1">
              שם ה-Hook / תווית לזיהוי (למשל: פזמון אקוסטי)
            </label>
            <input
              type="text"
              value={hookLabel}
              onChange={(e) => setHookLabel(e.target.value)}
              placeholder="הכנס שם לקמפיין..."
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm transition cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? "יוצר..." : "צור קישור מעקב"}</span>
          </button>
        </form>

        <CampaignTable artistSlug={artist.artist_slug} campaigns={campaigns} />
      </div>
    </div>
  );
}
