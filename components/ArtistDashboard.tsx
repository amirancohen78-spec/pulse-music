"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import QRCode from "qrcode";

type LiveEvent = {
  id: string;
  event_type: string;
  source: string;
  platform: string | null;
  dwell_ms: number | null;
  created_at: string;
};

type SourceRow = {
  source: string;
  views: number;
  clicks: number;
  conversion_rate_pct: number;
};

type VariantRow = {
  variant_id: string;
  variant_index: number;
  title: string;
  plays: number;
  avg_dwell_ms: number;
  outbound_clicks: number;
  votes: number;
};
type FanRow = {
  id: string;
  fan_name: string | null;
  email: string | null;
  phone: string | null;
  source: string;
  created_at: string;
};

export function ArtistDashboard({
  campaignId,
  initialMode,
  initialSources,
  initialVariants,
  initialLiveEvents,
}: {
  campaignId: string;
  initialMode: "test" | "focus";
  initialSources: SourceRow[];
  initialVariants: VariantRow[];
  initialLiveEvents: LiveEvent[];
}) {
  const [mode, setMode] = useState<"test" | "focus">(initialMode);
  const [sources, setSources] = useState<SourceRow[]>(initialSources);
  const [variants, setVariants] = useState<VariantRow[]>(initialVariants);
  const [liveEvents, setLiveEvents] = useState<LiveEvent[]>(initialLiveEvents);
  const [qrTargetUrl, setQrTargetUrl] = useState("");
  const [artistSlug, setArtistSlug] = useState("");

  useEffect(() => {
    async function loadQrUrl() {
      const { data: camp } = await supabase
        .from("campaigns")
        .select("user_id")
        .eq("id", campaignId)
        .maybeSingle();

      let slug = "";
      if (camp?.user_id) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("artist_slug")
          .eq("id", camp.user_id)
          .maybeSingle();
        slug = prof?.artist_slug || "";
      }

      setArtistSlug(slug);
      const origin = window.location.origin;
      const target = slug
        ? `${origin}/${slug}?src=live_show`
        : `${origin}?src=live_show`;
      setQrTargetUrl(target);
    }

    void loadQrUrl();
  }, [campaignId]);

  const qrImageUrl = qrTargetUrl
    ? `https://qrserver.com{encodeURIComponent(qrTargetUrl)}`
    : "";

  const [qrDataUrl, setQrDataUrl] = useState("");

  useEffect(() => {
    if (!qrTargetUrl) return;
    QRCode.toDataURL(qrTargetUrl, {
      width: 400,
      margin: 2,
      color: {
        dark: "#10b981",
        light: "#09090b",
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error("QR generation error:", err));
  }, [qrTargetUrl]);

  function handleDownloadQr() {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `pulse-qr-${artistSlug || "live-show"}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const refreshStats = useCallback(async () => {
    const [{ data: srcData }, { data: varData }] = await Promise.all([
      supabase
        .from("v_source_breakdown")
        .select("*")
        .eq("campaign_id", campaignId),
      supabase
        .from("v_variant_performance")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("variant_index", { ascending: true }),
    ]);
    if (srcData) setSources(srcData as SourceRow[]);
    if (varData) setVariants(varData as VariantRow[]);
  }, [campaignId]);

  useEffect(() => {
    const channel = supabase
      .channel(`live-${campaignId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "events",
          filter: `campaign_id=eq.${campaignId}`,
        },
        (payload) => {
          const row = payload.new as LiveEvent;
          setLiveEvents((prev) => [row, ...prev].slice(0, 25));
          void refreshStats();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "fan_votes",
          filter: `campaign_id=eq.${campaignId}`,
        },
        () => {
          void refreshStats();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [campaignId, refreshStats]);

  async function toggleMode(nextMode: "test" | "focus") {
    setMode(nextMode);
    await supabase
      .from("campaigns")
      .update({ mode: nextMode })
      .eq("id", campaignId);
  }
  const [fans, setFans] = useState<FanRow[]>([]);

  useEffect(() => {
    supabase
      .from("fans")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setFans(data as FanRow[]);
      });
  }, [campaignId]);

  function exportFansToCsv() {
    if (fans.length === 0) return;
    const headers = ["שם", "אימייל", "טלפון", "מקור הגעה", "תאריך הצטרפות"];
    const rows = fans.map((f) => [
      f.fan_name || "",
      f.email || "",
      f.phone || "",
      f.source || "direct",
      new Date(f.created_at).toLocaleDateString("he-IL"),
    ]);
    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","),
        )
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pulse-fans-${campaignId.slice(0, 6)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main dir="rtl" className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-4 border-b border-zinc-800 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            חדר מצב – Live מול סטטיסטיקה
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            מעקב בזמן אמת + התפלגות המרה לפי מקור וסקיצה
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            onClick={() => void toggleMode("test")}
            className={`rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
              mode === "test"
                ? "bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/20"
                : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            מצב Test (רוטציה)
          </button>
          <button
            type="button"
            onClick={() => void toggleMode("focus")}
            className={`rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
              mode === "focus"
                ? "bg-purple-600 text-white shadow-lg shadow-purple-500/20"
                : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            מצב Focus (מיקוד)
          </button>
        </div>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl">
          <h2 className="mb-4 text-base font-bold text-white">
            סטטיסטיקה לפי מקור הגעה
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-xs text-zinc-400">
                  <th className="py-2.5">מקור</th>
                  <th className="py-2.5">כניסות</th>
                  <th className="py-2.5">קליקים</th>
                  <th className="py-2.5">המרה</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {sources.map((s) => (
                  <tr key={s.source}>
                    <td className="py-2.5 font-medium text-zinc-200">
                      {s.source}
                    </td>
                    <td className="py-2.5 text-zinc-300">{s.views}</td>
                    <td className="py-2.5 text-zinc-300">{s.clicks}</td>
                    <td className="py-2.5 font-bold text-emerald-400">
                      {s.conversion_rate_pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            פיד Realtime (אירועים אחרונים)
          </h2>
          <ul className="max-h-72 space-y-2 overflow-y-auto text-sm">
            {liveEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3.5 py-2.5"
              >
                <span className="text-zinc-200">
                  <strong className="text-purple-400">{ev.event_type}</strong> ·{" "}
                  {ev.source}
                  {ev.platform ? ` → ${ev.platform}` : ""}
                </span>
                <span className="text-xs text-zinc-500">
                  {ev.dwell_ms ? `${Math.round(ev.dwell_ms / 1000)}s` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl">
        <h2 className="mb-4 text-base font-bold text-white">מעבדת 4 הסקיצות</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] text-right text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-xs text-zinc-400">
                <th className="py-2.5">#</th>
                <th className="py-2.5">סקיצה</th>
                <th className="py-2.5">השמעות</th>
                <th className="py-2.5">זמן ממוצע</th>
                <th className="py-2.5">קליקים יוצאים</th>
                <th className="py-2.5">הצבעות</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {variants.map((v) => (
                <tr key={v.variant_id}>
                  <td className="py-3 font-bold text-emerald-400">
                    {v.variant_index}
                  </td>
                  <td className="py-3 font-medium text-white">{v.title}</td>
                  <td className="py-3 text-zinc-300">{v.plays}</td>
                  <td className="py-3 text-zinc-300">
                    {Math.round(v.avg_dwell_ms / 1000)}s
                  </td>
                  <td className="py-3 text-zinc-300">{v.outbound_clicks}</td>
                  <td className="py-3 font-bold text-purple-400">{v.votes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              מועדון מעריצים (VIP Fan Club) · {fans.length} נרשמים
            </h2>
            <p className="text-xs text-zinc-400">
              רשימת המאזינים שהשאירו פרטים לקבלת עדכונים והופעות
            </p>
          </div>
          <button
            type="button"
            disabled={fans.length === 0}
            onClick={exportFansToCsv}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-40"
          >
            ייצוא לאקסל (CSV) 📥
          </button>
        </div>

        {fans.length === 0 ? (
          <p className="py-4 text-center text-xs text-zinc-500">
            עדיין לא נרשמו מעריצים בקמפיין זה.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[450px] text-right text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-xs text-zinc-400">
                  <th className="py-2.5">שם</th>
                  <th className="py-2.5">אימייל</th>
                  <th className="py-2.5">טלפון / וואטסאפ</th>
                  <th className="py-2.5">מקור</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {fans.map((f) => (
                  <tr key={f.id}>
                    <td className="py-2.5 font-medium text-white">
                      {f.fan_name || "-"}
                    </td>
                    <td className="py-2.5 text-zinc-300" dir="ltr">
                      {f.email || "-"}
                    </td>
                    <td className="py-2.5 text-zinc-300" dir="ltr">
                      {f.phone || "-"}
                    </td>
                    <td className="py-2.5 text-xs text-emerald-400">
                      {f.source}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="rounded-2xl border border-purple-500/30 bg-zinc-900/80 p-5 shadow-xl">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          <div className="space-y-2 text-center sm:text-right">
            <span className="inline-block rounded-full bg-purple-500/20 px-3 py-0.5 text-[11px] font-bold text-purple-300">
              LIVE SHOW QR 📲
            </span>
            <h2 className="text-lg font-extrabold text-white">
              קוד QR להופעות, פוסטרים ומרצ&apos;נדייז
            </h2>
            <p className="max-w-md text-xs leading-relaxed text-zinc-400">
              הורד את הקוד והקרן אותו על מסך בהופעה או הדפס על פלייר. כל סריקה
              נרשמת אוטומטית תחת מקור{" "}
              <strong className="text-emerald-400">live_show</strong> כדי שתדע
              בדיוק כמה מאזינים הגיעו מההופעה!
            </p>
            {qrTargetUrl && (
              <p className="pt-1 text-[11px] text-zinc-500" dir="ltr">
                {qrTargetUrl}
              </p>
            )}
            <div className="pt-2">
              <button
                type="button"
                disabled={!qrImageUrl}
                onClick={() => void handleDownloadQr()}
                className="w-full rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-purple-500/20 transition hover:bg-purple-500 disabled:opacity-40 sm:w-auto"
              >
                הורד קוד QR כתמונה (PNG) ⬇️
              </button>
            </div>
          </div>

          {qrDataUrl && (
            <div className="mx-auto rounded-2xl border border-emerald-500/40 bg-zinc-950 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt="QR Code להופעה"
                className="h-36 w-36 rounded-xl"
              />
            </div>
          )}
          <button
            type="button"
            disabled={!qrDataUrl}
            onClick={handleDownloadQr}
            className="w-full rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-purple-500/20 transition hover:bg-purple-500 disabled:opacity-40"
          >
            הורד קוד QR כתמונה (PNG) ⬇️
          </button>
        </div>
      </section>
    </main>
  );
}
