"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Calendar, MapPin, Ticket, Sparkles, Users } from "lucide-react";

export interface ShowEvent {
  id: string;
  date: string; // פורמט ISO, לדוגמה: "2027-02-14T21:30:00"
  venue: string;
  city: string;
  ticketUrl?: string;
  status?: "available" | "low_tickets" | "sold_out" | "free";
  priceLabel?: string;
}

export interface TourDatesProps {
  artistName: string;
  shows: ShowEvent[];
  isOwner?: boolean;
  onTrackEvent?: (eventName: string, metadata?: Record<string, string>) => void;
}

const HEBREW_MONTHS = [
  "ינו׳",
  "פבר׳",
  "מרץ",
  "אפר׳",
  "מאי",
  "יוני",
  "יולי",
  "אוג׳",
  "ספט׳",
  "אוק׳",
  "נוב׳",
  "דצמ׳",
];

export const TourDates: React.FC<TourDatesProps> = ({
  artistName,
  shows,
  isOwner = false,
  onTrackEvent,
}) => {
  const router = useRouter();

  const handleTicketClick = (show: ShowEvent) => {
    if (show.status === "sold_out" || !show.ticketUrl) return;
    onTrackEvent?.("tour_ticket_click", {
      showId: show.id,
      venue: show.venue,
      city: show.city,
      date: show.date,
    });
    window.open(show.ticketUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-2xl mx-auto bg-zinc-900 text-white rounded-3xl border border-zinc-800 shadow-2xl p-6 space-y-5 text-right"
    >
      {/* כותרת */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 mb-2">
            <Calendar className="w-3.5 h-3.5" />
            <span>הופעות קרובות</span>
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight">
            {artistName} • Live on Stage
          </h2>
        </div>
      </div>

      {/* רשימת הופעות */}
      {shows.length === 0 ? (
        <div className="text-center py-8 text-zinc-400 text-sm bg-zinc-950/60 rounded-2xl border border-zinc-800/80">
          תאריכי הופעות חדשים יפורסמו ממש בקרוב! 🎤
        </div>
      ) : (
        <div className="space-y-3">
          {shows.map((show) => {
            const d = new Date(show.date);
            const day = String(d.getDate()).padStart(2, "0");
            const month = HEBREW_MONTHS[d.getMonth()] || "";
            const time = d.toLocaleTimeString("he-IL", {
              hour: "2-digit",
              minute: "2-digit",
            });
            const isSoldOut = show.status === "sold_out";

            return (
              <div
                key={show.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800/90 hover:border-zinc-700 transition"
              >
                {/* תאריך + פרטי מקום */}
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col items-center justify-center shrink-0">
                    <span className="text-xl font-black text-emerald-400 leading-none">
                      {day}
                    </span>
                    <span className="text-xs font-bold text-zinc-400 mt-1">
                      {month}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-base text-white">
                        {show.venue}
                      </h3>
                      {show.status === "low_tickets" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          <Sparkles className="w-3 h-3" />
                          כרטיסים אחרונים
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                      <span>
                        {show.city} • פתיחת דלתות {time}
                      </span>
                    </p>
                  </div>
                </div>

                {/* כפתור כרטיסים */}
                <button
                  type="button"
                  disabled={isSoldOut}
                  onClick={() => handleTicketClick(show)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shrink-0 ${
                    isSoldOut
                      ? "bg-red-500/15 text-red-400 border border-red-500/30 cursor-not-allowed"
                      : "bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-md cursor-pointer"
                  }`}
                >
                  <Ticket className="w-4 h-4" />
                  <span>
                    {isSoldOut
                      ? "Sold Out"
                      : show.status === "free"
                        ? "כניסה חופשית"
                        : show.priceLabel
                          ? `כרטיסים (${show.priceLabel})`
                          : "לרכישת כרטיסים"}
                  </span>
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      const dateOnly = show.date.split("T")[0] || "";
                      const timeOnly =
                        show.date.split("T")[1]?.slice(0, 5) || "21:00";
                      const params = new URLSearchParams({
                        newGig: "1",
                        date: dateOnly,
                        time: timeOnly,
                        location: `${show.venue}, ${show.city}`,
                      });
                      router.push(`/gigs?${params.toString()}`);
                    }}
                    className="px-3.5 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 bg-purple-600/20 hover:bg-purple-600/35 text-purple-300 border border-purple-500/40 transition cursor-pointer shrink-0"
                  >
                    <Users className="w-4 h-4" />
                    <span>חפש נגן להופעה</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
