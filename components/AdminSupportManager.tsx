"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { LifeBuoy, CheckCircle2, RefreshCw, Mail, Clock } from "lucide-react";

const ADMIN_EMAIL = "amirancohen78@gmail.com";

interface SupportTicket {
  id: string;
  user_email: string | null;
  artist_name: string | null;
  category: string;
  message: string;
  status: string;
  created_at: string;
}

export const AdminSupportManager: React.FC = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [closingId, setClosingId] = useState<string | null>(null);

  const loadTickets = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("status", "open")
      .order("created_at", { ascending: false });
    setTickets((data as SupportTicket[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!active) return;
      if (user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        setIsAdmin(true);
        const { data } = await supabase
          .from("support_tickets")
          .select("*")
          .eq("status", "open")
          .order("created_at", { ascending: false });
        if (active) setTickets((data as SupportTicket[]) || []);
      }
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCloseTicket = async (id: string) => {
    setClosingId(id);
    await supabase
      .from("support_tickets")
      .update({ status: "closed" })
      .eq("id", id);
    setClosingId(null);
    await loadTickets();
  };

  if (!isAdmin) return null;
  return (
    <div
      dir="rtl"
      className="p-5 rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-sky-950/25 border border-sky-500/40 shadow-2xl space-y-4 text-right"
    >
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 mb-1.5">
            <LifeBuoy className="w-3.5 h-3.5" />
            <span>פניות תמיכה ומנויים (Admin)</span>
          </span>
          <h3 className="text-lg font-extrabold text-white">
            פניות שהופנו מה-AI למנהל המערכת ({tickets.length})
          </h3>
        </div>

        <button
          type="button"
          onClick={loadTickets}
          className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
          title="רענן פניות"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-zinc-400 py-3 text-center">
          טוען פניות פתוחות...
        </p>
      ) : tickets.length === 0 ? (
        <p className="text-xs text-zinc-400 py-3 text-center bg-zinc-950/60 rounded-2xl border border-zinc-800">
          אין כרגע פניות תמיכה או ביטול/שדרוג מנוי פתוחות.
        </p>
      ) : (
        <div className="space-y-2.5">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold">
                    {t.category === "cancellation"
                      ? "בקשת ביטול מנוי"
                      : "מנוי / פנייה לאדמין"}
                  </span>
                  <strong className="text-white">{t.artist_name}</strong>
                  {t.user_email && (
                    <span
                      dir="ltr"
                      className="inline-flex items-center gap-1 text-zinc-400"
                    >
                      <Mail className="w-3 h-3" />
                      {t.user_email}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-zinc-500 text-[11px]">
                    <Clock className="w-3 h-3" />
                    {new Date(t.created_at).toLocaleString("he-IL")}
                  </span>
                </div>
                <p className="text-xs text-zinc-200 bg-zinc-900/90 p-3 rounded-xl border border-zinc-800/80">
                  {t.message}
                </p>
              </div>

              <button
                type="button"
                disabled={closingId === t.id}
                onClick={() => handleCloseTicket(t.id)}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>סמן כטופל</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
