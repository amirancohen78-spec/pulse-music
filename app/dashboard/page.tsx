"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import CampaignTable, { CampaignStats } from "@/components/CampaignTable";
import PulseCard from "@/components/PulseCard";
import { INBOUND_SOURCES, OUTBOUND_PLATFORMS } from "@/lib/platforms";
import {
  Plus,
  ExternalLink,
  Loader2,
  Settings,
  Save,
  RefreshCw,
  Users,
  Radio,
} from "lucide-react";
import Link from "next/link";

interface Artist {
  id: string;
  artist_slug: string;
  artist_name: string;
  cover_url: string | null;
  spotify_url: string | null;
  apple_music_url: string | null;
  youtube_url: string | null;
  youtube_music_url: string | null;
  deezer_url: string | null;
  soundcloud_url: string | null;
  tiktok_sound_url: string | null;
  hook_preview_url: string | null;
  release_mode: "pre_save" | "live";
  active_mode: "pulse" | "stats";
}

interface FanLead {
  id: string;
  contact: string;
  created_at: string;
}

export default function DashboardPage() {
  const [artist, setArtist] = useState<Artist | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignStats[]>([]);
  const [fanLeads, setFanLeads] = useState<FanLead[]>([]);
  const [platformTotals, setPlatformTotals] = useState<Record<string, number>>(
    {},
  );
  const [pulseStats, setPulseStats] = useState({
    views24h: 0,
    hookPlays24h: 0,
    outbound24h: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [source, setSource] = useState<string>("tiktok");
  const [hookLabel, setHookLabel] = useState("");
  const [creating, setCreating] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editCover, setEditCover] = useState("");
  const [editSpotify, setEditSpotify] = useState("");
  const [editAppleMusic, setEditAppleMusic] = useState("");
  const [editYoutube, setEditYoutube] = useState("");
  const [editYoutubeMusic, setEditYoutubeMusic] = useState("");
  const [editDeezer, setEditDeezer] = useState("");
  const [editSoundcloud, setEditSoundcloud] = useState("");
  const [editTiktokSound, setEditTiktokSound] = useState("");
  const [editHookUrl, setEditHookUrl] = useState("");
  const [editReleaseMode, setEditReleaseMode] = useState<"pre_save" | "live">(
    "live",
  );
  useEffect(() => {
    let isMounted = true;

    async function fetchDashboardData() {
      const { data: artistData } = await supabase
        .from("artists")
        .select("*")
        .limit(1)
        .single();

      if (!isMounted) return;

      if (!artistData) {
        setLoading(false);
        return;
      }

      const typedArtist = artistData as Artist;
      setArtist(typedArtist);
      setEditName(typedArtist.artist_name || "");
      setEditSlug(typedArtist.artist_slug || "");
      setEditCover(typedArtist.cover_url || "");
      setEditSpotify(typedArtist.spotify_url || "");
      setEditAppleMusic(typedArtist.apple_music_url || "");
      setEditYoutube(typedArtist.youtube_url || "");
      setEditYoutubeMusic(typedArtist.youtube_music_url || "");
      setEditDeezer(typedArtist.deezer_url || "");
      setEditSoundcloud(typedArtist.soundcloud_url || "");
      setEditTiktokSound(typedArtist.tiktok_sound_url || "");
      setEditHookUrl(typedArtist.hook_preview_url || "");
      setEditReleaseMode(typedArtist.release_mode || "live");

      const [{ data: campaignsData }, { data: logsData }, { data: leadsData }] =
        await Promise.all([
          supabase
            .from("campaigns")
            .select("id, code, source, hook_label")
            .eq("artist_id", typedArtist.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("click_logs")
            .select("campaign_id, event_type, created_at")
            .eq("artist_id", typedArtist.id)
            .neq("device_bucket", "bot"),
          supabase
            .from("fan_leads")
            .select("id, contact, created_at")
            .eq("artist_id", typedArtist.id)
            .order("created_at", { ascending: false })
            .limit(20),
        ]);

      if (!isMounted) return;

      setFanLeads((leadsData as FanLead[]) || []);

      const logs = logsData || [];
      const oneDayAgo = new Date(
        Date.now() - 24 * 60 * 60 * 1000,
      ).toISOString();
      const outboundEvents = new Set<string>([
        ...OUTBOUND_PLATFORMS.map((p) => p.eventType),
        "outbound_other",
      ]);

      const recentLogs = logs.filter((l) => l.created_at >= oneDayAgo);
      setPulseStats({
        views24h: recentLogs.filter((l) => l.event_type === "view").length,
        hookPlays24h: recentLogs.filter((l) => l.event_type === "play_hook")
          .length,
        outbound24h: recentLogs.filter((l) => outboundEvents.has(l.event_type))
          .length,
      });

      const totals: Record<string, number> = {};
      for (const platform of OUTBOUND_PLATFORMS) {
        totals[platform.shortLabel] = logs.filter(
          (l) => l.event_type === platform.eventType,
        ).length;
      }
      setPlatformTotals(totals);

      const formattedCampaigns: CampaignStats[] = (campaignsData || []).map(
        (c) => {
          const cLogs = logs.filter((l) => l.campaign_id === c.id);
          const breakdown: Record<string, number> = {};
          for (const platform of OUTBOUND_PLATFORMS) {
            breakdown[platform.shortLabel] = cLogs.filter(
              (l) => l.event_type === platform.eventType,
            ).length;
          }

          return {
            id: c.id,
            code: c.code,
            source: c.source,
            hook_label: c.hook_label,
            views: cLogs.filter((l) => l.event_type === "view").length,
            hookPlays: cLogs.filter((l) => l.event_type === "play_hook").length,
            outboundClicks: cLogs.filter((l) =>
              outboundEvents.has(l.event_type),
            ).length,
            platformBreakdown: breakdown,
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
  useEffect(() => {
    if (!artist?.id) return;

    const channel = supabase
      .channel("pulse-realtime-logs")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "click_logs",
          filter: `artist_id=eq.${artist.id}`,
        },
        () => {
          setRefreshTrigger((prev) => prev + 1);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [artist?.id]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artist) return;
    setSavingProfile(true);

    const cleanSlug = editSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-");

    const { error } = await supabase
      .from("artists")
      .update({
        artist_name: editName.trim(),
        artist_slug: cleanSlug || artist.artist_slug,
        cover_url: editCover.trim() || null,
        spotify_url: editSpotify.trim() || null,
        apple_music_url: editAppleMusic.trim() || null,
        youtube_url: editYoutube.trim() || null,
        youtube_music_url: editYoutubeMusic.trim() || null,
        deezer_url: editDeezer.trim() || null,
        soundcloud_url: editSoundcloud.trim() || null,
        tiktok_sound_url: editTiktokSound.trim() || null,
        hook_preview_url: editHookUrl.trim() || null,
        release_mode: editReleaseMode,
      })
      .eq("id", artist.id);

    if (!error) {
      setShowSettings(false);
      setRefreshTrigger((prev) => prev + 1);
    }
    setSavingProfile(false);
  };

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
        <h1 className="text-2xl font-bold mb-2">ברוך הבא ל-Pulse Music</h1>
        <p className="text-zinc-400 text-sm max-w-md mb-6">
          עדיין לא הוגדר פרופיל אמן במסד הנתונים. לחץ למטה כדי ליצור פרופיל דמו
          ראשון:
        </p>
        <button
          onClick={async () => {
            setLoading(true);
            const { error } = await supabase.from("artists").insert({
              artist_name: "אמן לדוגמה",
              artist_slug: "demo",
              release_mode: "live",
              active_mode: "pulse",
            });
            if (error) {
              alert("שגיאת Supabase: " + error.message);
              setLoading(false);
            } else {
              setRefreshTrigger((prev) => prev + 1);
            }
          }}
          className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm transition cursor-pointer"
        >
          + צור פרופיל אמן ראשון
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 md:p-8" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">
                {artist.artist_name} — דשבורד ניטור
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Radio className="w-3 h-3 animate-pulse" />
                <span>חי</span>
              </span>
            </div>
            <p className="text-zinc-400 text-sm">
              מעקב קישורים וביצועי Hooks בכל המדיות בזמן אמת
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRefreshTrigger((prev) => prev + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-sm text-zinc-300 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>רענן</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-medium transition cursor-pointer"
            >
              <Settings className="w-4 h-4 text-emerald-400" />
              <span>הגדרות פרופיל ומדיות</span>
            </button>
            <Link
              href={`/${artist.artist_slug}`}
              target="_blank"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-sm font-medium transition"
            >
              <span>צפייה בעמוד האמן</span>
              <ExternalLink className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {showSettings && (
          <form
            onSubmit={handleSaveProfile}
            className="p-5 rounded-2xl bg-zinc-900 border border-emerald-500/30 space-y-4"
          >
            <h2 className="text-lg font-bold text-emerald-400">
              עריכת פרטי אמן וקישורים לכל הפלטפורמות
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  שם האמן / השיר
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  כתובת קישור באנגלית (Slug)
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={editSlug}
                  onChange={(e) => setEditSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  מצב השקה
                </label>
                <select
                  value={editReleaseMode}
                  onChange={(e) =>
                    setEditReleaseMode(e.target.value as "pre_save" | "live")
                  }
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
                >
                  <option value="live">השיר באוויר (Live)</option>
                  <option value="pre_save">לפני השקה (Pre-Save)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  תמונת עטיפה (URL)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={editCover}
                  onChange={(e) => setEditCover(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Spotify URL
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={editSpotify}
                  onChange={(e) => setEditSpotify(e.target.value)}
                  placeholder="https://spotify.com..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Apple Music URL
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={editAppleMusic}
                  onChange={(e) => setEditAppleMusic(e.target.value)}
                  placeholder="https://apple.com..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  YouTube (קליפ) URL
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={editYoutube}
                  onChange={(e) => setEditYoutube(e.target.value)}
                  placeholder="https://youtube.com..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  YouTube Music URL
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={editYoutubeMusic}
                  onChange={(e) => setEditYoutubeMusic(e.target.value)}
                  placeholder="https://youtube.com..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Deezer URL
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={editDeezer}
                  onChange={(e) => setEditDeezer(e.target.value)}
                  placeholder="https://deezer.com..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  SoundCloud URL
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={editSoundcloud}
                  onChange={(e) => setEditSoundcloud(e.target.value)}
                  placeholder="https://soundcloud.com..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  TikTok Sound URL (לשימוש בסאונד)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={editTiktokSound}
                  onChange={(e) => setEditTiktokSound(e.target.value)}
                  placeholder="https://tiktok.com..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  קובץ אודיו Hook (MP3 URL)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={editHookUrl}
                  onChange={(e) => setEditHookUrl(e.target.value)}
                  placeholder="https://.../hook.mp3"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? "שומר..." : "שמור שינויים"}</span>
              </button>
            </div>
          </form>
        )}
        <PulseCard
          views24h={pulseStats.views24h}
          hookPlays24h={pulseStats.hookPlays24h}
          outboundClicks24h={pulseStats.outbound24h}
        />

        <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
          <h2 className="text-sm font-bold text-zinc-300 mb-3">
            התפלגות לחיצות האזנה לפי מדיה (סה״כ)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
            {OUTBOUND_PLATFORMS.map((platform) => (
              <div
                key={platform.id}
                className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 text-center"
              >
                <div className="text-xs text-zinc-400 truncate">
                  {platform.shortLabel}
                </div>
                <div className="text-xl font-extrabold text-emerald-400 mt-1">
                  {platformTotals[platform.shortLabel] || 0}
                </div>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleCreateCampaign}
          className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs text-zinc-400 mb-1">
              מדיה / מקור הגעה
            </label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
            >
              {INBOUND_SOURCES.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-[2] min-w-[200px]">
            <label className="block text-xs text-zinc-400 mb-1">
              שם ה-Hook / תווית לזיהוי
            </label>
            <input
              type="text"
              value={hookLabel}
              onChange={(e) => setHookLabel(e.target.value)}
              placeholder="לדוגמה: פזמון פתיחה / סטורי יום חמישי..."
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

        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">
              מעריצים שנרשמו לעדכונים ({fanLeads.length})
            </h2>
          </div>
          {fanLeads.length === 0 ? (
            <p className="text-sm text-zinc-400">
              עדיין לא נרשמו מעריצים דרך הטופס בעמוד האמן.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {fanLeads.map((lead) => (
                <span
                  key={lead.id}
                  dir="ltr"
                  className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200"
                >
                  {lead.contact}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
