"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  Clock,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
  Mic2,
  Rocket,
  CheckCircle2,
} from "lucide-react";

interface CalendarNote {
  id: string;
  dateKey: string; // YYYY-MM-DD
  text: string;
}

interface TourShowItem {
  id?: string;
  date: string;
  venue: string;
  city: string;
}

interface ArtistCalendarWidgetProps {
  artistId: string;
  tourShows?: TourShowItem[] | null;
  releaseDate?: string | null;
  releaseTitle?: string | null;
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getHebrewDayShort(d: Date): string {
  try {
    const parts = new Intl.DateTimeFormat("he-IL-u-ca-hebrew", {
      day: "numeric",
      month: "long",
    }).formatToParts(d);
    const dayPart = parts.find((p) => p.type === "day")?.value || "";
    const monthPart = parts.find((p) => p.type === "month")?.value || "";
    return `${dayPart} ${monthPart}`.trim();
  } catch {
    return "";
  }
}

function getFullHebrewDate(d: Date): string {
  try {
    return new Intl.DateTimeFormat("he-IL-u-ca-hebrew", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  } catch {
    return "";
  }
}

export const ArtistCalendarWidget: React.FC<ArtistCalendarWidgetProps> = ({
  artistId,
  tourShows = [],
  releaseDate,
  releaseTitle,
}) => {
  const [now, setNow] = useState<Date | null>(null);
  const [viewDate, setViewDate] = useState<Date>(() => new Date());
  const [selectedKey, setSelectedKey] = useState<string>(() =>
    toDateKey(new Date()),
  );
  const [notes, setNotes] = useState<CalendarNote[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(`pulse_cal_notes_${artistId}`);
      return saved ? (JSON.parse(saved) as CalendarNote[]) : [];
    } catch {
      return [];
    }
  });
  const [newNoteText, setNewNoteText] = useState("");

  useEffect(() => {
    const startTimeout = setTimeout(() => setNow(new Date()), 0);
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearTimeout(startTimeout);
      clearInterval(timer);
    };
  }, []);
  const saveNotes = (updated: CalendarNote[]) => {
    setNotes(updated);
    try {
      localStorage.setItem(
        `pulse_cal_notes_${artistId}`,
        JSON.stringify(updated),
      );
    } catch {
      // ignore
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;
    const item: CalendarNote = {
      id: `n_${Date.now()}`,
      dateKey: selectedKey,
      text: newNoteText.trim(),
    };
    saveNotes([item, ...notes]);
    setNewNoteText("");
  };

  const handleDeleteNote = (id: string) => {
    saveNotes(notes.filter((n) => n.id !== id));
  };

  // מיפוי אירועים (הופעות, השקה, ומשימות אישיות) לפי תאריך
  const eventsByDate = useMemo(() => {
    const map: Record<
      string,
      { type: "show" | "release" | "note"; label: string; id?: string }[]
    > = {};

    for (const s of tourShows || []) {
      if (!s.date) continue;
      const key = s.date.slice(0, 10);
      if (!map[key]) map[key] = [];
      map[key].push({
        type: "show",
        label: `הופעה: ${s.venue}${s.city ? ` (${s.city})` : ""}`,
      });
    }

    if (releaseDate) {
      const key = releaseDate.slice(0, 10);
      if (!map[key]) map[key] = [];
      map[key].push({
        type: "release",
        label: `השקת סינגל: ${releaseTitle || "הסינגל החדש"}`,
      });
    }

    for (const n of notes) {
      if (!map[n.dateKey]) map[n.dateKey] = [];
      map[n.dateKey].push({
        type: "note",
        label: n.text,
        id: n.id,
      });
    }

    return map;
  }, [tourShows, releaseDate, releaseTitle, notes]);
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = ראשון
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthTitle = new Intl.DateTimeFormat("he-IL", {
    month: "long",
    year: "numeric",
  }).format(viewDate);

  const startHeb = new Intl.DateTimeFormat("he-IL-u-ca-hebrew", {
    month: "long",
  }).format(new Date(year, month, 1));
  const endHeb = new Intl.DateTimeFormat("he-IL-u-ca-hebrew", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month, daysInMonth));
  const hebrewMonthSpan =
    startHeb === endHeb.split(" ")[0] ? endHeb : `${startHeb} – ${endHeb}`;

  const todayKey = now ? toDateKey(now) : "";
  const selectedEvents = eventsByDate[selectedKey] || [];
  const selectedDateObj = new Date(selectedKey + "T12:00:00");

  return (
    <div
      dir="rtl"
      className="rounded-3xl bg-zinc-900 border border-zinc-800 overflow-hidden shadow-xl text-right"
    >
      {/* פס שעון חי + תאריך עברי ולועזי */}
      <div className="p-4 sm:p-5 bg-gradient-to-l from-emerald-950/50 via-zinc-900 to-zinc-950 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div
              dir="ltr"
              className="text-2xl sm:text-3xl font-black tracking-wider text-white tabular-nums text-right"
            >
              {now
                ? now.toLocaleTimeString("he-IL", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })
                : "--:--:--"}
            </div>
            <div className="text-xs text-zinc-400 mt-0.5">
              {now
                ? now.toLocaleDateString("he-IL", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : ""}
            </div>
          </div>
        </div>

        <div className="px-4 py-2.5 rounded-2xl bg-zinc-950/90 border border-emerald-500/25 text-right">
          <span className="text-[11px] font-bold text-emerald-400 block">
            תאריך עברי היום
          </span>
          <span className="text-sm font-extrabold text-white">
            {now ? getFullHebrewDate(now) : ""}
          </span>
        </div>
      </div>
      {/* כותרת ניווט חודשי */}
      <div className="p-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-emerald-400" />
          <h3 className="text-base font-extrabold text-white">{monthTitle}</h3>
          <span className="text-xs text-zinc-400">({hebrewMonthSpan})</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month - 1, 1))}
            className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
            title="חודש קודם"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const t = new Date();
              setViewDate(t);
              setSelectedKey(toDateKey(t));
            }}
            className="px-3 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-emerald-300 cursor-pointer"
          >
            היום
          </button>
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month + 1, 1))}
            className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
            title="חודש הבא"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ימי השבוע */}
      <div className="grid grid-cols-7 bg-zinc-950/60 border-b border-zinc-800/80 text-center py-2 text-[11px] font-bold text-zinc-400">
        {["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "שבת"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      {/* תאי הימים */}
      <div className="grid grid-cols-7 gap-1 p-2.5 bg-zinc-950/40">
        {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
          <div key={`empty_${idx}`} className="h-14 sm:h-16 rounded-xl" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const dayNum = idx + 1;
          const cellDate = new Date(year, month, dayNum);
          const key = toDateKey(cellDate);
          const isToday = key === todayKey;
          const isSelected = key === selectedKey;
          const dayEvents = eventsByDate[key] || [];
          const hebShort = getHebrewDayShort(cellDate);

          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedKey(key)}
              className={`h-14 sm:h-16 p-1.5 rounded-xl border flex flex-col justify-between text-right transition cursor-pointer ${
                isSelected
                  ? "bg-emerald-500/20 border-emerald-400 shadow-md"
                  : isToday
                    ? "bg-zinc-800/90 border-emerald-500/50"
                    : "bg-zinc-900/70 border-zinc-800/70 hover:bg-zinc-800/60"
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span
                  className={`text-xs font-extrabold ${
                    isToday ? "text-emerald-400" : "text-white"
                  }`}
                >
                  {dayNum}
                </span>
                <span className="text-[9px] sm:text-[10px] text-zinc-400 truncate">
                  {hebShort}
                </span>
              </div>

              {/* נקודות חיווי לאירועים ביום הזה */}
              {dayEvents.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap">
                  {dayEvents.slice(0, 3).map((ev, i) => (
                    <span
                      key={i}
                      className={`w-2 h-2 rounded-full ${
                        ev.type === "show"
                          ? "bg-amber-400"
                          : ev.type === "release"
                            ? "bg-purple-400"
                            : "bg-emerald-400"
                      }`}
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* פאנל פירוט והוספת תזכורת ליום הנבחר */}
      <div className="p-4 bg-zinc-950 border-t border-zinc-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-zinc-200">
            לו״ז ליום{" "}
            <span className="text-emerald-400">
              {selectedDateObj.toLocaleDateString("he-IL", {
                day: "numeric",
                month: "long",
              })}
            </span>{" "}
            <span className="text-zinc-400">
              ({getFullHebrewDate(selectedDateObj)})
            </span>
          </div>
        </div>

        {selectedEvents.length === 0 ? (
          <p className="text-xs text-zinc-500">
            אין הופעות או תזכורות רשומות לתאריך זה.
          </p>
        ) : (
          <div className="space-y-1.5">
            {selectedEvents.map((ev, idx) => (
              <div
                key={idx}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  {ev.type === "show" ? (
                    <Mic2 className="w-3.5 h-3.5 text-amber-400" />
                  ) : ev.type === "release" ? (
                    <Rocket className="w-3.5 h-3.5 text-purple-400" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span className="text-zinc-200 font-semibold">
                    {ev.label}
                  </span>
                </div>

                {ev.type === "note" && ev.id && (
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(ev.id!)}
                    className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                    title="מחק תזכורת"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAddNote} className="flex gap-2 pt-1">
          <input
            type="text"
            value={newNoteText}
            onChange={(e) => setNewNoteText(e.target.value)}
            placeholder="הוסף תזכורת / חזרה / יעד לתאריך זה..."
            className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>הוסף</span>
          </button>
        </form>
      </div>
    </div>
  );
};
