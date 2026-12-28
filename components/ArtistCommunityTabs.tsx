"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Radio, Lock, Headphones, Film } from "lucide-react";
import PremiereParty from "./PremiereParty";
import LiveGigMode from "./LiveGigMode";
import ArtistVault from "./ArtistVault";
import DemoFeedbackPlayer from "./DemoFeedbackPlayer";
import TopFansBadge from "./TopFansBadge";
import AiLyricKaraokeStudio from "./AiLyricKaraokeStudio";
import { FeatureHelpButton, FeaturePlanGate } from "./SmartFeatureAssistant";

export default function ArtistCommunityTabs({
  artistSlug,
  artistUserId,
  existingSongs = [],
}: {
  artistSlug: string;
  artistUserId?: string;
  existingSongs?: string[];
}) {
  const [activeTab, setActiveTab] = useState<
    "live" | "vault" | "demos" | "clip"
  >("live");
  const [hasLiveActivity, setHasLiveActivity] = useState(false);
  const [hasVaultActivity, setHasVaultActivity] = useState(false);

  useEffect(() => {
    async function checkBadges() {
      const [{ data: gig }, { data: premiere }, { data: vault }] =
        await Promise.all([
          supabase
            .from("live_gigs")
            .select("is_live")
            .eq("artist_slug", artistSlug)
            .maybeSingle(),
          supabase
            .from("artist_premieres")
            .select("is_active")
            .eq("artist_slug", artistSlug)
            .maybeSingle(),
          supabase
            .from("artist_vault")
            .select("is_active")
            .eq("artist_slug", artistSlug)
            .maybeSingle(),
        ]);

      setHasLiveActivity(Boolean(gig?.is_live || premiere?.is_active));
      setHasVaultActivity(Boolean(vault?.is_active));
    }

    void checkBadges();
  }, [artistSlug]);

  return (
    <div dir="rtl" className="max-w-3xl mx-auto px-4 pb-16 pt-4">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-black text-white">
            אזור קהילה, לייב וסקיצות ✨
          </h2>
          <FeatureHelpButton
            featureId={
              activeTab === "live"
                ? "live_gig"
                : activeTab === "vault"
                  ? "fan_vault"
                  : activeTab === "clip"
                    ? "clip_creator"
                    : "demo_feedback"
            }
          />
        </div>

        <div className="flex flex-wrap gap-1.5 bg-zinc-900 p-1.5 rounded-2xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setActiveTab("live")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeTab === "live"
                ? "bg-rose-600 text-white shadow-md shadow-rose-600/20"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>לייב והשקות</span>
            {hasLiveActivity && (
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("vault")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeTab === "vault"
                ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>כספת VIP</span>
            {hasVaultActivity && (
              <span className="h-2 w-2 rounded-full bg-amber-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("demos")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeTab === "demos"
                ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>סקיצות ומשוב</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("clip")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeTab === "clip"
                ? "bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>יצירת קליפ 🎬</span>
          </button>
        </div>
      </div>

      <div>
        {activeTab === "live" && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <FeatureHelpButton featureId="premiere_party" />
            </div>
            <FeaturePlanGate featureId="premiere_party">
              <PremiereParty
                artistSlug={artistSlug}
                artistUserId={artistUserId}
              />
            </FeaturePlanGate>

            <FeaturePlanGate featureId="live_gig">
              <LiveGigMode
                artistSlug={artistSlug}
                artistUserId={artistUserId}
                existingSongs={existingSongs}
              />
            </FeaturePlanGate>
          </div>
        )}

        {activeTab === "vault" && (
          <div className="space-y-4">
            <FeaturePlanGate featureId="fan_vault">
              <ArtistVault
                artistSlug={artistSlug}
                artistUserId={artistUserId}
              />
            </FeaturePlanGate>
            <TopFansBadge artistSlug={artistSlug} />
          </div>
        )}

        {activeTab === "demos" && (
          <FeaturePlanGate featureId="demo_feedback">
            <DemoFeedbackPlayer artistSlug={artistSlug} />
          </FeaturePlanGate>
        )}

        {activeTab === "clip" && (
          <FeaturePlanGate featureId="clip_creator">
            <AiLyricKaraokeStudio defaultArtistName={artistSlug} />
          </FeaturePlanGate>
        )}
      </div>
    </div>
  );
}
