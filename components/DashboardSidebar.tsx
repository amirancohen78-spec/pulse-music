"use client";

import React from "react";
import {
  BarChart3,
  Link2,
  Sparkles,
  HeartHandshake,
  Palette,
  Archive,
} from "lucide-react";

export type DashboardCategory =
  | "overview"
  | "campaigns"
  | "ai_studio"
  | "community"
  | "settings"
  | "archive";

interface DashboardSidebarProps {
  activeCategory: DashboardCategory;
  onSelectCategory: (cat: DashboardCategory) => void;
}

export const DASHBOARD_CATEGORIES: {
  key: DashboardCategory;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}[] = [
  {
    key: "overview",
    label: "סקירה ונתונים חיים",
    subtitle: "דופק 24 שעות, משפך ופלטפורמות",
    icon: <BarChart3 className="w-4 h-4" />,
  },
  {
    key: "campaigns",
    label: "קישורים וקמפיינים",
    subtitle: "יצירת קישורי מעקב וכלי שיווק",
    icon: <Link2 className="w-4 h-4" />,
  },
  {
    key: "ai_studio",
    label: "אולפן AI ושיפור שירים",
    subtitle: "דוקטור שירים, סטודיו AI ומדריכים",
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    key: "community",
    label: "קהילה ומעריצים",
    subtitle: "אישור הקדשות ורשימת נרשמים",
    icon: <HeartHandshake className="w-4 h-4" />,
  },
  {
    key: "settings",
    label: "עמוד אמן, הופעות ומדיות",
    subtitle: "עיצוב, EPK, הופעות ושירים מוגמרים",
    icon: <Palette className="w-4 h-4" />,
  },
  {
    key: "archive",
    label: "ארכיון שירים וקמפיינים",
    subtitle: "עריכה, שחזור ומחיקה לצמיתות",
    icon: <Archive className="w-4 h-4" />,
  },
];

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  activeCategory,
  onSelectCategory,
}) => {
  return (
    <aside className="w-full lg:w-64 shrink-0">
      {/* תצוגת מובייל: פס קטגוריות נגלל לרוחב */}
      <div className="flex lg:hidden gap-2 overflow-x-auto pb-2 no-scrollbar">
        {DASHBOARD_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => onSelectCategory(cat.key)}
              className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition cursor-pointer border ${
                isActive
                  ? "bg-emerald-500 text-zinc-950 border-emerald-400 shadow-lg"
                  : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:bg-zinc-800"
              }`}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* תצוגת מחשב: תפריט צד ימני קבוע */}
      <nav className="hidden lg:flex flex-col gap-2 p-3 rounded-3xl bg-zinc-900/90 border border-zinc-800 sticky top-6 shadow-xl">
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
              <div className="min-w-0">
                <div
                  className={`text-xs font-extrabold truncate ${
                    isActive ? "text-emerald-300" : "text-zinc-200"
                  }`}
                >
                  {cat.label}
                </div>
                <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                  {cat.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
