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
import { Archive, RotateCcw, Trash2 } from "lucide-react";

type Variant = {
  id: string;
  variant_index: number;
  title: string;
  audio_url: string;
  spotify_url: string | null;
  youtube_url: string | null;
  apple_music_url: string | null;
  is_archived?: boolean | null;
};

type Campaign = {
  id: string;
  user_id?: string | null;
  title: string;
  slug: string;
  mode: "test" | "focus";
  focus_source: SourceChannel | null;
  meta_pixel_id?: string | null;
  tiktok_pixel_id?: string | null;
};

const emptySubscribe = () => () => {};

export function ListenerLanding({
  campaign,
  variants,
  rawSource,
  refBy,
  isOwner = false,
}: {
  campaign: Campaign;
  variants: Variant[];
  rawSource: string | null;
  refBy: string | null;
  isOwner?: boolean;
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
  const [localVariants, setLocalVariants] = useState<Variant[]>(variants);
  const [variantBusyId, setVariantBusyId] = useState<string | null>(null);
  const [votedVariantId, setVotedVariantId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [ambassadorTag, setAmbassadorTag] = useState("");
  const [fanName, setFanName] = useState("");
  const [fanEmail, setFanEmail] = useState("");
  const [fanPhone, setFanPhone] = useState("");
  const [fanJoined, setFanJoined] = useState(false);
  const [fanLoading, setFanLoading] = useState(false);
  const playStartRef = useRef<Record<string, number>>({});

  const [prevVariants, setPrevVariants] = useState<Variant[]>(variants);
  if (variants !== prevVariants) {
    setPrevVariants(variants);
    setLocalVariants(variants);
  }

  const handleToggleVariantArchive = async (v: Variant) => {
    setVariantBusyId(v.id);
    const nextVal = !v.is_archived;
    const { error } = await supabase
      .from("track_variants")
      .update({ is_archived: nextVal })
      .eq("id", v.id);
    if (!error) {
      setLocalVariants((prev) =>
        prev.map((item) =>
          item.id === v.id ? { ...item, is_archived: nextVal } : item,
        ),
      );
    }
    setVariantBusyId(null);
  };

  const handleDeleteVariant = async (v: Variant) => {
    if (!window.confirm(`למחוק לצמיתות את "${v.title}" מהקמפיין?`)) return;
    setVariantBusyId(v.id);
    const { error } = await supabase
      .from("track_variants")
      .delete()
      .eq("id", v.id);
    if (!error) {
      setLocalVariants((prev) => prev.filter((item) => item.id !== v.id));
    }
    setVariantBusyId(null);
  };

  const shownVariants = useMemo(() => {
    const activeList = isOwner
      ? localVariants
      : localVariants.filter((v) => !v.is_archived);

    if (activeList.length <= 2) return activeList;
    if (campaign.mode === "focus") return activeList.slice(0, 1);

    const seed = sessionId
      .split("")
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const start = seed % activeList.length;
    return [activeList[start], activeList[(start + 1) % activeList.length]];
  }, [localVariants, isOwner, campaign.mode, sessionId]);
  const shareUrl = useMemo(() => {
    if (!isClient) return "";
    const url = new URL(window.location.href);
    url.searchParams.set("src", source);
    const cleanRef = ambassadorTag.trim().replace(/[^a-zA-Z0-9_.-]/g, "");
    url.searchParams.set("ref", cleanRef || sessionId.slice(0, 8));
    return url.toString();
  }, [isClient, source, sessionId, ambassadorTag]);

  useEffect(() => {
    if (!isClient) return;
    trackPageView({ campaignId: campaign.id, source, refBy });
  }, [isClient, campaign.id, source, refBy]);

  useEffect(() => {
    if (!isClient) return;

    if (campaign.meta_pixel_id && typeof window !== "undefined") {
      const w = window as unknown as Record<string, unknown>;
      if (!w.fbq) {
        const s = document.createElement("script");
        s.innerHTML = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://facebook.net');fbq('init','${campaign.meta_pixel_id}');fbq('track','PageView');`;
        document.head.appendChild(s);
      }
    }

    if (campaign.tiktok_pixel_id && typeof window !== "undefined") {
      const w = window as unknown as Record<string, unknown>;
      if (!w.ttq) {
        const s = document.createElement("script");
        s.innerHTML = `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var i="https://tiktok.com";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${campaign.tiktok_pixel_id}');ttq.page();}(window,document,'ttq');`;
        document.head.appendChild(s);
      }
    }
  }, [isClient, campaign.meta_pixel_id, campaign.tiktok_pixel_id]);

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

  function fireConversionPixels() {
    const w = window as unknown as {
      fbq?: (...args: unknown[]) => void;
      ttq?: { track?: (event: string) => void };
    };
    w.fbq?.("track", "Lead");
    w.ttq?.track?.("SubmitForm");
  }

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
      fireConversionPixels();
    }
  }

  async function handleJoinFanClub(e: React.FormEvent) {
    e.preventDefault();
    if (!fanEmail.trim() && !fanPhone.trim()) return;
    setFanLoading(true);
    const { error } = await supabase.from("fans").insert({
      campaign_id: campaign.id,
      artist_user_id: campaign.user_id ?? null,
      fan_name: fanName.trim() || null,
      email: fanEmail.trim() || null,
      phone: fanPhone.trim() || null,
      source,
    });
    setFanLoading(false);
    if (!error) {
      setFanJoined(true);
      fireConversionPixels();
    }
  }

  function handleCopyShare() {
    if (!shareUrl) return;
    void navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  if (shownVariants.length === 0) return null;

  return (
    <div dir="rtl" className="w-full max-w-2xl mx-auto space-y-6">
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
            className={`space-y-4 rounded-2xl border bg-zinc-900/80 p-4 shadow-xl backdrop-blur-sm sm:p-5 ${
              v.is_archived
                ? "border-amber-500/40 opacity-75"
                : "border-zinc-800"
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">
                  <span className="ml-2 text-emerald-400">
                    #{v.variant_index}
                  </span>
                  {v.title}
                </h3>
                {v.is_archived && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                    בארכיון
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={Boolean(votedVariantId)}
                onClick={() => void handleVote(v.id)}
                className={`w-full rounded-xl px-4 py-2 text-xs font-bold transition sm:w-auto cursor-pointer ${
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

            {isOwner && (
              <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={variantBusyId === v.id}
                  onClick={() => handleToggleVariantArchive(v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  {v.is_archived ? (
                    <>
                      <RotateCcw className="w-3 h-3" />
                      <span>החזר מהארכיון</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-3 h-3" />
                      <span>העבר לארכיון</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={variantBusyId === v.id}
                  onClick={() => handleDeleteVariant(v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>מחק שיר</span>
                </button>
              </div>
            )}
          </article>
        ))}
      </section>
      <section className="space-y-3 rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-emerald-950/30 to-zinc-900/90 p-5 shadow-xl">
        <div className="space-y-1">
          <span className="inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
            VIP FAN CLUB 🎟️
          </span>
          <h3 className="text-base font-extrabold text-white">
            הצטרפו למועדון המעריצים הקרוב
          </h3>
          <p className="text-xs text-zinc-400">
            קבלו גישה מוקדמת לסינגלים הבאים, גרסאות אקוסטיות והטבות להופעות
            ישירות לנייד או למייל
          </p>
        </div>

        {fanJoined ? (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-center text-sm font-bold text-emerald-300">
            איזה כיף! נרשמת בהצלחה למועדון המעריצים ✓
          </div>
        ) : (
          <form onSubmit={handleJoinFanClub} className="space-y-2.5">
            <input
              value={fanName}
              onChange={(e) => setFanName(e.target.value)}
              placeholder="שם פרטי"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="email"
                dir="ltr"
                value={fanEmail}
                onChange={(e) => setFanEmail(e.target.value)}
                placeholder="Email (אימייל)"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="tel"
                dir="ltr"
                value={fanPhone}
                onChange={(e) => setFanPhone(e.target.value)}
                placeholder="WhatsApp / טלפון"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={fanLoading || (!fanEmail.trim() && !fanPhone.trim())}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
            >
              {fanLoading ? "מצרף אותך..." : "צרפו אותי לעדכונים בלעדיים ✨"}
            </button>
          </form>
        )}
      </section>

      {shareUrl && (
        <footer className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm">
          <p className="text-xs font-semibold text-zinc-300">
            שתף עם חברים (לינק שגרירים אישי למעקב):
          </p>
          <input
            value={ambassadorTag}
            onChange={(e) => setAmbassadorTag(e.target.value)}
            placeholder="הכנס כינוי / אינסטגרם באנגלית (אופציונלי) לדירוג השגרירים"
            dir="ltr"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white placeholder-zinc-600 focus:border-purple-500 focus:outline-none"
          />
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
              className="shrink-0 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-purple-500 cursor-pointer"
            >
              {copied ? "הועתק ✓" : "העתק"}
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
