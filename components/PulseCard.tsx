"use client";

import {
  Activity,
  Eye,
  PlayCircle,
  ExternalLink,
  TrendingUp,
} from "lucide-react";

interface PulseCardProps {
  views24h: number;
  hookPlays24h: number;
  outboundClicks24h: number;
}

export default function PulseCard({
  views24h,
  hookPlays24h,
  outboundClicks24h,
}: PulseCardProps) {
  const conversionRate =
    views24h > 0 ? Math.round((outboundClicks24h / views24h) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-emerald-400">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
        </span>
        <Activity className="w-5 h-5" />
        <h2 className="text-lg font-bold text-white">
          דופק חי (24 שעות אחרונות)
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
            <span>כניסות אמיתיות</span>
            <Eye className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{views24h}</div>
        </div>

        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
            <span>האזנות ל-Hook</span>
            <PlayCircle className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">
            {hookPlays24h}
          </div>
        </div>

        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
            <span>קליקים להאזנה</span>
            <ExternalLink className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400">
            {outboundClicks24h}
          </div>
        </div>

        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
            <span>אחוז המרה (CTR)</span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-amber-400">
            {conversionRate}%
          </div>
        </div>
      </div>
    </div>
  );
}
