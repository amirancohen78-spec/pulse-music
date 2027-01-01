"use client";

import { SmartLinkWizard } from "@/components/SmartLinkWizard";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import CampaignTable, { CampaignStats } from "@/components/CampaignTable";
import MarketingTools from "@/components/MarketingTools";
import PulseCard from "@/components/PulseCard";
import ProfileSettingsForm from "@/components/ProfileSettingsForm";
import { INBOUND_SOURCES, OUTBOUND_PLATFORMS } from "@/lib/platforms";
import {
  Plus,
  ExternalLink,
  Loader2,
  RefreshCw,
  Users,
  Fingerprint,
  Music,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import AiStudioAnalyzer from "@/components/AiStudioAnalyzer";
import FinishedTracksManager from "@/components/FinishedTracksManager";
import PulseInbox from "@/components/PulseInbox";
import DistributionGuides from "@/components/DistributionGuides";
import { PulseFunnelAnalytics } from "@/components/PulseFunnelAnalytics";
import { AppInstallPrompt } from "@/components/AppInstallPrompt";
import { FanWall } from "@/components/FanWall";
import { AIReleaseDoctor } from "@/components/AIReleaseDoctor";
import { AdminUpgradeManager } from "@/components/AdminUpgradeManager";
import { ArchiveManager } from "@/components/ArchiveManager";
import {
  DashboardSidebar,
  DashboardCategory,
} from "@/components/DashboardSidebar";
import { AdminSupportManager } from "@/components/AdminSupportManager";
import { ArtistCalendarWidget } from "@/components/ArtistCalendarWidget";
import { TeaserVideoGenerator } from "@/components/TeaserVideoGenerator";
import { CollabBoard } from "@/components/CollabBoard";
import MixMelodyMakeoverStudio from "@/components/MixMelodyMakeoverStudio";
import { TierGate } from "@/components/TierGate";
import { TrackTagGeneratorForm } from "@/components/TrackTagGeneratorForm";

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
}

export default function DashboardPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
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
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [source, setSource] = useState<string>("tiktok");
  const [hookLabel, setHookLabel] = useState("");
  const [creating, setCreating] = useState(false);
  const [activeCategory, setActiveCategory] =
    useState<DashboardCategory>("overview");

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    setRefreshTrigger((p) => p + 1);
    setTimeout(() => setIsRefreshing(false), 700);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace("/login");
      else setAuthChecked(true);
    });
  }, [router]);

  const handleRegisterBiometric = async () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const authAny = supabase.auth as any;
      if (typeof authAny.registerPasskey === "function") {
        const { error } = await authAny.registerPasskey({
          friendlyName: "Pulse Music Device",
        });
        if (error) throw error;
        alert("זיהוי טביעת אצבע / Face ID הוגדר בהצלחה!");
        return;
      }
      const { error } = await supabase.auth.mfa.enroll({
        factorType: "webauthn",
        friendlyName: "Pulse Biometric",
      });
      if (error) throw error;
      alert("זיהוי ביומטרי נרשם בהצלחה!");
    } catch (err: unknown) {
      alert(
        "שים לב: " +
          (err instanceof Error ? err.message : "שגיאה בהגדרת הזיהוי הביומטרי"),
      );
    }
  };

  useEffect(() => {
    if (!authChecked) return;
    let isMounted = true;

    async function fetchData() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!isMounted || !user) return;

      const { data: artistData } = await supabase
        .from("artists")
        .select("*")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (!isMounted) return;
      if (!artistData) {
        setArtist(null);
        setLoading(false);
        return;
      }

      const typedArtist = artistData as Artist;
      setArtist(typedArtist);

      const [{ data: camps }, { data: logsData }, { data: leadsData }] =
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
            .select("id, contact")
            .eq("artist_id", typedArtist.id)
            .order("created_at", { ascending: false })
            .limit(20),
        ]);

      if (!isMounted) return;
      setFanLeads((leadsData as FanLead[]) || []);

      const logs = logsData || [];
      const oneDayAgo = new Date(Date.now() - 86400000).toISOString();
      const outboundEvents = new Set<string>([
        ...OUTBOUND_PLATFORMS.map((p) => p.eventType),
        "outbound_other",
      ]);
      const recent = logs.filter((l) => l.created_at >= oneDayAgo);

      setPulseStats({
        views24h: recent.filter((l) => l.event_type === "view").length,
        hookPlays24h: recent.filter((l) => l.event_type === "play_hook").length,
        outbound24h: recent.filter((l) => outboundEvents.has(l.event_type))
          .length,
      });

      const totals: Record<string, number> = {};
      for (const p of OUTBOUND_PLATFORMS) {
        totals[p.shortLabel] = logs.filter(
          (l) => l.event_type === p.eventType,
        ).length;
      }
      setPlatformTotals(totals);

      setCampaigns(
        (camps || []).map((c) => {
          const cLogs = logs.filter((l) => l.campaign_id === c.id);
          const breakdown: Record<string, number> = {};
          for (const p of OUTBOUND_PLATFORMS) {
            breakdown[p.shortLabel] = cLogs.filter(
              (l) => l.event_type === p.eventType,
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
        }),
      );
      setLoading(false);
    }

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [refreshTrigger, authChecked]);
  useEffect(() => {
    if (!artist?.id) return;
    const channel = supabase
      .channel("pulse-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "click_logs",
          filter: `artist_id=eq.${artist.id}`,
        },
        () => setRefreshTrigger((p) => p + 1),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [artist?.id]);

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
      setRefreshTrigger((p) => p + 1);
    }
    setCreating(false);
  };

  if (!authChecked) return null;
  if (loading)
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );

  if (!artist) {
    return (
      <div
        className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center p-6 text-center"
        dir="rtl"
      >
        <h1 className="text-2xl font-bold mb-4">ברוך הבא ל-Pulse Music</h1>
        <button
          onClick={async () => {
            setLoading(true);
            const {
              data: { user },
            } = await supabase.auth.getUser();
            if (!user) return;

            const defaultName =
              user.user_metadata?.full_name ||
              user.email?.split("@")[0] ||
              "אמן חדש";
            const uniqueSlug = `${defaultName
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;

            await supabase.from("artists").insert({
              user_id: user.id,
              artist_name: defaultName,
              artist_slug: uniqueSlug,
              release_mode: "live",
              active_mode: "pulse",
            });
            setRefreshTrigger((p) => p + 1);
          }}
          className="px-6 py-3 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-sm cursor-pointer"
        >
          + צור פרופיל אמן ראשון
        </button>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-zinc-950 text-white p-4 sm:p-8 pb-28"
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              Pulse Music • Dashboard
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
              {artist.artist_name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs sm:text-sm text-zinc-300 cursor-pointer transition active:scale-95 disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-4 h-4 text-emerald-400 transition-transform ${
                  isRefreshing ? "animate-spin" : ""
                }`}
              />
              <span>{isRefreshing ? "מרענן..." : "רענן"}</span>
            </button>
            <Link
              href={`/${artist.artist_slug}`}
              target="_blank"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <span>צפייה בעמוד האמן</span>
              <ExternalLink className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={handleRegisterBiometric}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-emerald-500/30 text-xs sm:text-sm text-emerald-400 cursor-pointer whitespace-nowrap"
            >
              <Fingerprint className="w-4 h-4" />
              <span className="hidden sm:inline">הגדר טביעת אצבע</span>
              <span className="sm:hidden">ביומטרי</span>
            </button>
            <Link
              href="/pricing"
              className="px-3.5 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-300 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <span>
                מסלול:{" "}
                {(
                  (artist as { plan_tier?: string }).plan_tier || "free"
                ).toUpperCase()}{" "}
                • שדרוג
              </span>
            </Link>
          </div>
        </div>

        <AdminUpgradeManager onApproved={handleManualRefresh} />
        <AdminSupportManager />
        <AppInstallPrompt accentHex="#10b981" />

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <DashboardSidebar
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
          />
          <main
            id="dashboard-main-content"
            className="flex-1 w-full min-w-0 space-y-6 scroll-mt-20"
          >
            {activeCategory === "overview" && (
              <>
                <PulseCard
                  views24h={pulseStats.views24h}
                  hookPlays24h={pulseStats.hookPlays24h}
                  outboundClicks24h={pulseStats.outbound24h}
                />
                <ArtistCalendarWidget
                  artistId={artist.id}
                  tourShows={
                    (
                      artist as {
                        tour_shows?: {
                          date: string;
                          venue: string;
                          city: string;
                        }[];
                      }
                    ).tour_shows
                  }
                  releaseDate={
                    (artist as { presave_release_date?: string })
                      .presave_release_date
                  }
                  releaseTitle={
                    (artist as { presave_track_title?: string })
                      .presave_track_title
                  }
                />

                <PulseFunnelAnalytics
                  accentHex="#10b981"
                  metrics={{
                    views: pulseStats.views24h,
                    musicClicks:
                      pulseStats.hookPlays24h + pulseStats.outbound24h,
                    deepEngagement: pulseStats.outbound24h,
                    fanLeads: fanLeads.length,
                  }}
                />

                <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
                  <h2 className="text-sm font-bold text-zinc-300 mb-3">
                    התפלגות לחיצות האזנה לפי מדיה (סה״כ)
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                    {OUTBOUND_PLATFORMS.map((p) => (
                      <div
                        key={p.id}
                        className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 text-center"
                      >
                        <div className="text-xs text-zinc-400 truncate">
                          {p.shortLabel}
                        </div>
                        <div className="text-xl font-extrabold text-emerald-400 mt-1">
                          {platformTotals[p.shortLabel] || 0}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeCategory === "inbox" && (
              <PulseInbox
                artistId={artist.id}
                totalViews={campaigns.reduce(
                  (sum, c) => sum + (c.views || 0),
                  0,
                )}
                totalOutbound={campaigns.reduce(
                  (sum, c) =>
                    sum +
                    Object.entries(c).reduce(
                      (s, [k, v]) =>
                        k.includes("click") && typeof v === "number"
                          ? s + v
                          : s,
                      0,
                    ),
                  0,
                )}
              />
            )}
            {activeCategory === "campaigns" && (
              <>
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
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{creating ? "יוצר..." : "צור קישור מעקב"}</span>
                  </button>
                </form>

                <CampaignTable
                  artistSlug={artist.artist_slug}
                  campaigns={campaigns}
                />

                <MarketingTools
                  artistSlug={artist.artist_slug}
                  campaigns={campaigns}
                  fanLeads={fanLeads}
                />
              </>
            )}

            {activeCategory === "ai_studio" && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-500/30 bg-gradient-to-l from-amber-500/10 via-zinc-900 to-zinc-950 p-5 shadow-xl">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-0.5 text-[11px] font-black text-amber-300">
                      <Sparkles className="w-3 h-3" />
                      <span>PRO STUDIO · לכותבים ומלחינים</span>
                    </span>
                    <h2 className="text-lg font-black text-white">
                      מלחין ומפיק סקיצות ממלל
                    </h2>
                    <p className="text-xs text-zinc-400">
                      הדבק מילות שיר וקבל מהלך אקורדים, מנגינת פזמון, הקלטת שירה
                      חיה וייצוא קובץ WAV.
                    </p>
                  </div>
                  <Link
                    href="/studio/sketch"
                    className="inline-flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 px-5 py-2.5 text-xs font-black text-zinc-950 shadow-lg transition"
                  >
                    <Music className="w-4 h-4" />
                    <span>פתח אולפן סקיצות</span>
                  </Link>
                </div>

                <TierGate
                  requiredTier="pro"
                  featureName="Mix & Melody Makeover AI"
                  featureDescription="ניתוח אודיו חכם, שיפור מיקס בזמן אמת וייצוא קבצי אולפן WAV זמינים למנויי PULSE PRO."
                >
                  <MixMelodyMakeoverStudio
                    artistId={artist.id}
                    artistName={artist.artist_name}
                  />
                </TierGate>
                <TrackTagGeneratorForm
                  artistId={artist.id}
                  artistSlug={artist.artist_slug}
                  onCreated={() => setRefreshTrigger((p) => p + 1)}
                />

                <AiStudioAnalyzer
                  artistId={artist.id}
                  artistName={artist.artist_name}
                  artistSlug={artist.artist_slug}
                  onCampaignCreated={() => setRefreshTrigger((p) => p + 1)}
                />

                <TierGate
                  requiredTier="plus"
                  featureName="מחולל עטיפות וקליפ טיזר AI"
                  featureDescription="יצירת עטיפות אלבום וקליפים קצרים לרשתות זמינה החל ממסלול ביניים Plus (39 ₪) ומעלה."
                >
                  <TeaserVideoGenerator
                    artistId={artist.id}
                    artistName={artist.artist_name}
                    defaultCoverUrl={artist.cover_url}
                  />
                </TierGate>

                <AIReleaseDoctor artistName={artist.artist_name} />

                <DistributionGuides />
              </>
            )}

            {activeCategory === "community" && (
              <>
                <CollabBoard
                  artistId={artist.id}
                  artistName={artist.artist_name}
                  artistSlug={artist.artist_slug}
                />

                <FanWall
                  artistId={artist.id}
                  artistName={artist.artist_name}
                  isAdminMode={true}
                />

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
              </>
            )}
            {activeCategory === "settings" && (
              <>
                <SmartLinkWizard
                  artist={artist}
                  onPublished={() => {
                    setRefreshTrigger((p) => p + 1);
                  }}
                />

                <ProfileSettingsForm
                  artist={artist}
                  onSaved={() => {
                    setRefreshTrigger((p) => p + 1);
                  }}
                />

                <FinishedTracksManager artistId={artist.id} />
              </>
            )}

            {activeCategory === "settings" && (
              <>
                <ProfileSettingsForm
                  artist={artist}
                  onSaved={() => {
                    setRefreshTrigger((p) => p + 1);
                  }}
                />

                <FinishedTracksManager artistId={artist.id} />
              </>
            )}

            {activeCategory === "archive" && (
              <ArchiveManager
                artistId={artist.id}
                onRestored={handleManualRefresh}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
