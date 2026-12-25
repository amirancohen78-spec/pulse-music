"use client";

import React from "react";
import {
  TrendingUp,
  Eye,
  Headphones,
  Share2,
  UserPlus,
  Sparkles,
} from "lucide-react";

export interface FunnelMetrics {
  views: number;
  musicClicks: number;
  deepEngagement: number;
  fanLeads: number;
}

interface PulseFunnelAnalyticsProps {
  metrics: FunnelMetrics;
  accentHex?: string;
}

export const PulseFunnelAnalytics: React.FC<PulseFunnelAnalyticsProps> = ({
  metrics,
  accentHex = "#10b981",
}) => {
  const safeViews = Math.max(metrics.views, 1);

  const steps = [
    {
      id: "views",
      label: "כניסות לעמוד האמן",
      count: metrics.views,
      percent: 100,
      icon: <Eye className="w-4 h-4 text-zinc-300" />,
      barOpacity: 1,
    },
    {
      id: "music",
      label: "האזנות ו-Pre-Save",
      count: metrics.musicClicks,
      percent: Math.min(
        100,
        Math.round((metrics.musicClicks / safeViews) * 100),
      ),
      icon: <Headphones className="w-4 h-4 text-emerald-400" />,
      barOpacity: 0.85,
    },
    {
      id: "engage",
      label: "אינטראקציות (סטורי / הופעות / וואטסאפ)",
      count: metrics.deepEngagement,
      percent: Math.min(
        100,
        Math.round((metrics.deepEngagement / safeViews) * 100),
      ),
      icon: <Share2 className="w-4 h-4 text-purple-400" />,
      barOpacity: 0.7,
    },
    {
      id: "leads",
      label: "לידים וקהילה (נרשמו לעדכונים)",
      count: metrics.fanLeads,
      percent: Math.min(100, Math.round((metrics.fanLeads / safeViews) * 100)),
      icon: <UserPlus className="w-4 h-4 text-amber-400" />,
      barOpacity: 0.55,
    },
  ];

  const totalConversion =
    metrics.views > 0
      ? ((metrics.musicClicks / metrics.views) * 100).toFixed(1)
      : "0.0";

  return (
    <div
      dir="rtl"
      className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-xl space-y-5 text-right"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 mb-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Pulse Funnel • משפך המרות</span>
          </span>
          <h3 className="text-lg font-extrabold text-white">
            מסע המעריץ בעמוד שלך
          </h3>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-center">
          <span className="block text-[11px] text-zinc-400">
            אחוז המרה להאזנה
          </span>
          <span
            className="text-xl font-black tabular-nums"
            style={{ color: accentHex }}
          >
            {totalConversion}%
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {steps.map((step) => (
          <div key={step.id} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-bold text-zinc-200">
                {step.icon}
                <span>{step.label}</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <span className="font-extrabold text-white">
                  {step.count.toLocaleString()}
                </span>
                <span className="text-zinc-500 text-[11px]">
                  ({step.percent}%)
                </span>
              </div>
            </div>

            <div className="w-full h-3 rounded-full bg-zinc-950 border border-zinc-800/80 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.max(step.count > 0 ? 4 : 0, step.percent)}%`,
                  backgroundColor: accentHex,
                  opacity: step.barOpacity,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="p-3.5 rounded-xl bg-zinc-950/90 border border-zinc-800/80 flex items-start gap-2.5 text-xs text-zinc-300">
        <Sparkles
          className="w-4 h-4 shrink-0 mt-0.5"
          style={{ color: accentHex }}
        />
        <p className="leading-relaxed">
          {metrics.views === 0
            ? "שתף את קישור העמוד שלך בסטורי ובביו כדי להתחיל למדוד את משפך ההמרות בזמן אמת."
            : Number(totalConversion) >= 35
              ? "ביצועים מעולים! אחוז גבוה מהמבקרים לוחצים להאזנה — זה הזמן לקדם גם את כרטיס הציטוט לסטורי."
              : "טיפ לשיפור: הוסף קובץ הצצה (Hook Preview) קצר של 15 שניות בראש העמוד כדי להעלות את אחוז הלחיצות להאזנה."}
        </p>
      </div>
    </div>
  );
};
