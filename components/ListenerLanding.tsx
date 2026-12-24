"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { supabase } from "@/lib/supabase";
import {
  getOrCreateSessionId,
  normalizeSource,
  trackPageView,
  type SourceChannel,
} from "@/lib/tracking";

type Variant = {
  id: string;
  variant_index: number;
  title: string;
  audio_url: string;
  spotify_url: string | null;
  youtube_url: string | null;
  apple_music_url: string | null;
};

type Campaign = {
  id: string;
  title: string;
  slug: string;
  mode: "test" | "focus";
  focus_source: SourceChannel | null;
};

const emptySubscribe = () => () => {};

export function ListenerLanding({
  campaign,
  variants,
  rawSource,
  refBy,
}: {
  campaign: Campaign;
  variants: Variant[];
  rawSource: string | null;
  refBy: string | null;
}) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const source = useMemo(() => normalizeSource(rawSource), [rawSource]);
  const sessionId = useMemo(
    () => (isClient ? getOrCreateSessionId() : "ssr-session"),
    [isClient],
  );
  const [votedVariantId, setVotedVariantId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const playStartRef = useRef<Record<string, number>>({});

  const shownVariants = useMemo(() => {
    if (variants.length <= 2) return variants;
    if (campaign.mode === "focus") return variants.slice(0, 1);

    const seed = sessionId
      .split("")
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const start = seed % variants.length;
    return [variants[start], variants[(start + 1) % variants.length]];
  }, [variants, campaign.mode, sessionId]);

  const shareUrl = useMemo(() => {
    if (!isClient) return "";
    const url = new URL(window.location.href);
    url.searchParams.set("src", source);
    url.searchParams.set("ref", sessionId.slice(0, 8));
    return url.toString();
  }, [isClient, source, sessionId]);

  useEffect(() => {
    if (!isClient) return;
    trackPageView({ campaignId: campaign.id, source, refBy });
  }, [isClient, campaign.id, source, refBy]);

  useEffect(() => {
    if (!isClient || sessionId === "ssr-session") return;
    supabase
      .from("fan_votes")
      .select("variant_id")
      .eq("campaign_id", campaign.id)
      .eq("session_id", sessionId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.variant_id) setVotedVariantId(data.variant_id);
      });
  }, [isClient, campaign.id, sessionId]);

  async function logEvent(params: {
    variantId: string | null;
    eventType: "audio_play" | "outbound_click";
    platform?: "spotify" | "apple_music" | "youtube";
    dwellMs?: number;
  }) {
    await supabase.from("events").insert({
      campaign_id: campaign.id,
      variant_id: params.variantId,
      event_type: params.eventType,
      source,
      platform: params.platform ?? null,
      ref_by: refBy,
      session_id: sessionId,
      dwell_ms: params.dwellMs ?? 0,
    });
  }

  async function handleVote(variantId: string) {
    if (votedVariantId) return;
    const { error } = await supabase.from("fan_votes").insert({
      campaign_id: campaign.id,
      variant_id: variantId,
      session_id: sessionId,
      source,
      supporter_handle: refBy,
    });
    if (!error || error.code === "23505") {
      setVotedVariantId(variantId);
    }
  }

  function handleCopyShare() {
    if (!shareUrl) return;
    void navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main dir="rtl" className="mx-auto max-w-xl space-y-6 px-4 py-6 sm:px-6">
      <header className="space-y-1.5 text-center sm:text-right">
        <span className="inline-block rounded-full border border-purple-500/40 bg-zinc-900 px-3.5 py-1 text-xs font-bold text-purple-300 shadow-sm">
          {campaign.mode === "test"
            ? "הצבעת קהל · בחר את הלהיט הבא"
            : "סינגל נבחר"}{" "}
          · {source}
        </span>

        <h2 className="text-xl font-extrabold text-white sm:text-2xl">
          {campaign.title}
        </h2>
      </header>

      <section className="space-y-4">
        {shownVariants.map((v, idx) => (
          <article
            key={v.id || idx}
            className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 shadow-xl backdrop-blur-sm sm:p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-base font-bold text-white">
                <span className="ml-2 text-emerald-400">
                  #{v.variant_index}
                </span>
                {v.title}
              </h3>
              <button
                type="button"
                disabled={Boolean(votedVariantId)}
                onClick={() => void handleVote(v.id)}
                className={`w-full rounded-xl px-4 py-2 text-xs font-bold transition sm:w-auto ${
                  votedVariantId === v.id
                    ? "bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/20"
                    : "border border-zinc-700 bg-zinc-800 text-white hover:border-emerald-500/50 hover:bg-zinc-700 disabled:opacity-40"
                }`}
              >
                {votedVariantId === v.id ? "הצבעת לשיר זה ✓" : "הצבע לשיר 🔥"}
              </button>
            </div>

            {v.audio_url && (
              <audio
                controls
                src={v.audio_url}
                className="h-10 w-full rounded-lg"
                onPlay={() => {
                  playStartRef.current[v.id] = Date.now();
                }}
                onPause={() => {
                  const start = playStartRef.current[v.id];
                  if (!start) return;
                  const dwellMs = Date.now() - start;
                  playStartRef.current[v.id] = 0;
                  if (dwellMs > 1000) {
                    void logEvent({
                      variantId: v.id,
                      eventType: "audio_play",
                      dwellMs,
                    });
                  }
                }}
              />
            )}

            <div className="grid grid-cols-1 gap-2 text-xs font-semibold sm:flex sm:flex-wrap">
              {v.spotify_url && (
                <a
                  href={v.spotify_url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    void logEvent({
                      variantId: v.id,
                      eventType: "outbound_click",
                      platform: "spotify",
                    })
                  }
                  className="rounded-xl bg-[#1DB954] px-4 py-2.5 text-center text-zinc-950 transition hover:opacity-90"
                >
                  האזן ב-Spotify
                </a>
              )}
              {v.apple_music_url && (
                <a
                  href={v.apple_music_url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    void logEvent({
                      variantId: v.id,
                      eventType: "outbound_click",
                      platform: "apple_music",
                    })
                  }
                  className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-center text-white transition hover:bg-zinc-700"
                >
                  Apple Music
                </a>
              )}
              {v.youtube_url && (
                <a
                  href={v.youtube_url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    void logEvent({
                      variantId: v.id,
                      eventType: "outbound_click",
                      platform: "youtube",
                    })
                  }
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-center text-red-300 transition hover:bg-red-500/20"
                >
                  צפה ב-YouTube
                </a>
              )}
            </div>
          </article>
        ))}
      </section>

      {shareUrl && (
        <footer className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm">
          <p className="text-xs font-semibold text-zinc-300">
            שתף עם חברים (לינק שגרירים אישי למעקב):
          </p>
          <div className="flex gap-2">
            <input
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-400"
              dir="ltr"
            />
            <button
              type="button"
              onClick={handleCopyShare}
              className="shrink-0 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-purple-500"
            >
              {copied ? "הועתק ✓" : "העתק"}
            </button>
          </div>
        </footer>
      )}
    </main>
  );
}
