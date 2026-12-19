"use client";

import { useState } from "react";
import { Copy, Check, BarChart3 } from "lucide-react";
import { INBOUND_SOURCES } from "@/lib/platforms";

export interface CampaignStats {
  id: string;
  code: string;
  source: string;
  hook_label: string | null;
  views: number;
  hookPlays: number;
  outboundClicks: number;
  platformBreakdown?: Record<string, number>;
}

interface CampaignTableProps {
  artistSlug: string;
  campaigns: CampaignStats[];
}

export default function CampaignTable({
  artistSlug,
  campaigns,
}: CampaignTableProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopyLink = (code: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const fullUrl = `${origin}/${artistSlug}?c=${code}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const getSourceLabel = (sourceId: string) => {
    return INBOUND_SOURCES.find((s) => s.id === sourceId)?.label || sourceId;
  };

  return (
    <div className="rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden">
      <div className="p-4 border-b border-zinc-800 flex items-center gap-2">
        <BarChart3 className="w-5 h-5 text-emerald-400" />
        <h2 className="text-lg font-bold text-white">
          השוואת Hooks וקמפיינים לפי מדיה (A/B)
        </h2>
      </div>

      {campaigns.length === 0 ? (
        <div className="p-8 text-center text-zinc-400 text-sm">
          עדיין לא נוצרו קישורי מעקב. צרו קמפיין ראשון למעלה!
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-zinc-950/60 text-zinc-400 text-xs">
              <tr>
                <th className="py-3 px-4">מקור מדיה / תווית Hook</th>
                <th className="py-3 px-4">כניסות</th>
                <th className="py-3 px-4">ניגוני Hook</th>
                <th className="py-3 px-4">לחיצות האזנה (ויעדים)</th>
                <th className="py-3 px-4">המרה (CTR)</th>
                <th className="py-3 px-4">קישור מעקב</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {campaigns.map((camp) => {
                const ctr =
                  camp.views > 0
                    ? Math.round((camp.outboundClicks / camp.views) * 100)
                    : 0;
                const breakdownEntries = Object.entries(
                  camp.platformBreakdown || {},
                ).filter(([, count]) => count > 0);

                return (
                  <tr key={camp.id} className="hover:bg-zinc-800/40 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">
                        {camp.hook_label || getSourceLabel(camp.source)}
                      </div>
                      <div className="text-xs text-zinc-400">
                        {getSourceLabel(camp.source)} • קוד: {camp.code}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold">{camp.views}</td>
                    <td className="py-3.5 px-4 text-purple-300">
                      {camp.hookPlays}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-emerald-400 font-bold">
                        {camp.outboundClicks}
                      </div>
                      {breakdownEntries.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {breakdownEntries.map(([plat, count]) => (
                            <span
                              key={plat}
                              className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] text-zinc-300"
                            >
                              {plat}: {count}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400">
                        {ctr}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(camp.code)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition cursor-pointer"
                      >
                        {copiedCode === camp.code ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>הועתק!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>העתק קישור</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
