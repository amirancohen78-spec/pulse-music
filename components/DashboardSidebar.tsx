"use client";

import React from "react";
import Link from "next/link";
import {
  BarChart3,
  Link2,
  Sparkles,
  HeartHandshake,
  Palette,
  Archive,
  Wand2,
  Image as ImageIcon,
  Mail,
  Music,
} from "lucide-react";

export type DashboardCategory =
  | "overview"
  | "inbox"
  | "campaigns"
  | "ai_studio"
  | "community"
  | "settings"
  | "archive";

interface DashboardSidebarProps {
  activeCategory: DashboardCategory;
  onSelectCategory: (cat: DashboardCategory) => void;
  unreadMessagesCount?: number;
}

export const DASHBOARD_CATEGORIES: {
  key: DashboardCategory;
  label: string;
  shortLabel: string;
  subtitle: string;
  badge?: "Plus" | "PRO";
  icon: React.ReactNode;
}[] = [
  {
    key: "overview",
    label: "סקירה ונתונים חיים",
    shortLabel: "נתונים חיים",
    subtitle: "דופק 24 שעות, משפך ופלטפורמות",
    icon: <BarChart3 className="w-4 h-4" />,
  },
  {
    key: "inbox",
    label: "תיבת הודעות (Inbox)",
    shortLabel: "הודעות",
    subtitle: "פניות מנגנים, מפיקים ועדכונים",
    icon: <Mail className="w-4 h-4" />,
  },
  {
    key: "campaigns",
    label: "קישורים וקמפיינים",
    shortLabel: "קמפיינים",
    subtitle: "יצירת קישורי מעקב וכלי שיווק",
    icon: <Link2 className="w-4 h-4" />,
  },
  {
    key: "ai_studio",
    label: "אולפן AI ושיפור שירים",
    shortLabel: "אולפן AI",
    subtitle: "מלחין סקיצות, Makeover ודוקטור שירים",
    badge: "PRO",
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    key: "community",
    label: "קהילה ומעריצים",
    shortLabel: "קהילה",
    subtitle: "אישור הקדשות ורשימת נרשמים",
    icon: <HeartHandshake className="w-4 h-4" />,
  },
  {
    key: "settings",
    label: "עמוד אמן, הופעות ומדיות",
    shortLabel: "עמוד והופעות",
    subtitle: "עיצוב, EPK, הופעות ושירים מוגמרים",
    icon: <Palette className="w-4 h-4" />,
  },
  {
    key: "archive",
    label: "ארכיון שירים וקמפיינים",
    shortLabel: "ארכיון",
    subtitle: "עריכה, שחזור ומחיקה לצמיתות",
    icon: <Archive className="w-4 h-4" />,
  },
];

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  activeCategory,
  onSelectCategory,
  unreadMessagesCount = 0,
}) => {
  const handleMobileSelect = (cat: DashboardCategory) => {
    onSelectCategory(cat);
    const contentEl = document.getElementById("dashboard-main-content");
    if (contentEl) {
      contentEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <aside dir="rtl" className="w-full lg:w-68 shrink-0">
      {/* תצוגת מובייל: כמוסות מרחפות וסרגל מהיר */}
      <div className="lg:hidden space-y-2.5 mb-4">
        <div className="grid grid-cols-3 gap-1.5 bg-zinc-900/90 backdrop-blur-md p-2 rounded-2xl border border-zinc-800 shadow-lg">
          {DASHBOARD_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleMobileSelect(cat.key)}
                className={`relative px-2 py-2.5 rounded-xl text-[11px] font-extrabold flex flex-col items-center justify-center gap-1 text-center transition cursor-pointer border ${
                  isActive
                    ? "bg-emerald-500 text-zinc-950 border-emerald-400 shadow-md"
                    : "bg-zinc-950/80 text-zinc-300 border-zinc-800/80 hover:bg-zinc-800"
                }`}
              >
                {cat.key === "inbox" && unreadMessagesCount > 0 && (
                  <span className="absolute top-1.5 left-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
                    {unreadMessagesCount}
                  </span>
                )}
                {cat.icon}
                <span className="truncate w-full">{cat.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <Link
            href="/studio/sketch"
            className="flex items-center justify-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] font-bold text-amber-200 hover:bg-amber-500/20 transition"
          >
            <Music className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">סקיצות AI</span>
          </Link>
          <Link
            href="/studio/makeover"
            className="flex items-center justify-center gap-1 rounded-full border border-purple-500/30 bg-purple-500/10 px-2.5 py-2 text-[11px] font-bold text-purple-200 hover:bg-purple-500/20 transition"
          >
            <Wand2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Makeover</span>
          </Link>
          <Link
            href="/studio/visualizer"
            className="flex items-center justify-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/20 transition"
          >
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">עטיפות AI</span>
          </Link>
        </div>
      </div>

      {/* תצוגת מחשב: תפריט צד ימני קבוע */}
      <nav className="hidden lg:flex flex-col gap-1.5 p-3 rounded-3xl bg-zinc-900/85 backdrop-blur-xl border border-zinc-800 sticky top-20 shadow-2xl">
        <div className="px-3 py-2 border-b border-zinc-800/80 mb-1">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
            תפריט ניהול אמן
          </span>
        </div>

        {DASHBOARD_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => onSelectCategory(cat.key)}
              className={`w-full text-right p-3 rounded-2xl transition cursor-pointer flex items-start gap-3 border ${
                isActive
                  ? "bg-emerald-500/15 border-emerald-500/40 text-white shadow-md"
                  : "bg-transparent border-transparent text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200"
              }`}
            >
              <div
                className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                  isActive
                    ? "bg-emerald-500 text-zinc-950"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {cat.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-xs font-extrabold truncate ${
                      isActive ? "text-emerald-300" : "text-zinc-200"
                    }`}
                  >
                    {cat.label}
                  </span>

                  {cat.key === "inbox" && unreadMessagesCount > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                      {unreadMessagesCount}
                    </span>
                  )}

                  {cat.badge && (
                    <span className="rounded-full border border-purple-400/30 bg-purple-500/15 px-2 py-0.5 text-[9px] font-black text-purple-300">
                      {cat.badge}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                  {cat.subtitle}
                </div>
              </div>
            </button>
          );
        })}

        <div className="mt-2 pt-3 border-t border-zinc-800/80 space-y-1.5">
          <span className="px-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
            Studio Suite
          </span>

          <Link
            href="/studio/sketch"
            className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/15 transition"
          >
            <span className="flex items-center gap-2 truncate">
              <Music className="w-4 h-4 shrink-0" />
              <span className="truncate">מלחין סקיצות ממלל</span>
            </span>
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[9px] font-black text-amber-300">
              PRO
            </span>
          </Link>

          <Link
            href="/studio/makeover"
            className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold text-purple-300 hover:bg-purple-500/15 transition"
          >
            <span className="flex items-center gap-2 truncate">
              <Wand2 className="w-4 h-4 shrink-0" />
              <span className="truncate">Mix &amp; Melody Makeover</span>
            </span>
            <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-[9px] font-black text-purple-300">
              PRO
            </span>
          </Link>

          <Link
            href="/studio/visualizer"
            className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/15 transition"
          >
            <span className="flex items-center gap-2 truncate">
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span className="truncate">עטיפות ווויזואליזר AI</span>
            </span>
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-black text-emerald-300">
              Plus
            </span>
          </Link>
        </div>
      </nav>
    </aside>
  );
};
