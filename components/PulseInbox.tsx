"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Inbox, CheckCheck, RefreshCw, BellRing, Sparkles } from "lucide-react";

interface NotificationItem {
  id: string;
  category: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface PulseInboxProps {
  artistId: string;
  totalViews: number;
  totalOutbound: number;
}

export default function PulseInbox({
  artistId,
  totalViews,
  totalOutbound,
}: PulseInboxProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [checkingMedia, setCheckingMedia] = useState(false);

  const loadNotifications = async () => {
    const { data } = await supabase
      .from("artist_notifications")
      .select("id, category, title, message, is_read, created_at")
      .eq("artist_id", artistId)
      .order("created_at", { ascending: false })
      .limit(20);
    setNotifications((data as NotificationItem[]) || []);
  };

  useEffect(() => {
    let active = true;
    supabase
      .from("artist_notifications")
      .select("id, category, title, message, is_read, created_at")
      .eq("artist_id", artistId)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (active) setNotifications((data as NotificationItem[]) || []);
      });

    const channel = supabase
      .channel(`inbox_${artistId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "artist_notifications",
          filter: `artist_id=eq.${artistId}`,
        },
        () => {
          loadNotifications();
        },
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistId]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkAllRead = async () => {
    await supabase
      .from("artist_notifications")
      .update({ is_read: true })
      .eq("artist_id", artistId)
      .eq("is_read", false);
    await loadNotifications();
  };

  const handleCheckMediaUpdates = async () => {
    setCheckingMedia(true);
    const conversionRate =
      totalViews > 0 ? Math.round((totalOutbound / totalViews) * 100) : 0;

    await supabase.from("artist_notifications").insert({
      artist_id: artistId,
      category: "media",
      title: "📡 דוח סריקת מדיות ופעילות חיצונית",
      message: `נרשמו ${totalViews} כניסות לעמוד ו-${totalOutbound} מעברים פעילים לפלטפורמות החיצוניות שלך (אחוז המרה: ${conversionRate}%). המשך לשתף את הקישור בסטורי ובטיקטוק!`,
    });

    await loadNotifications();
    setCheckingMedia(false);
    setIsOpen(true);
  };
  return (
    <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex items-center gap-2.5 text-right cursor-pointer"
        >
          <div className="relative p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
            <Inbox className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-pink-500 text-white text-[10px] font-black">
                {unreadCount}
              </span>
            )}
          </div>
          <div>
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <span>תיבת דואר נכנס והתראות (Pulse Inbox)</span>
              {unreadCount > 0 && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300">
                  {unreadCount} חדשות
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400">
              התראות חיות על לייקים, תגובות בעמוד, עדכוני מערכת ושינויים במדיות
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCheckMediaUpdates}
            disabled={checkingMedia}
            className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs text-emerald-300 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${checkingMedia ? "animate-spin" : ""}`}
            />
            <span>סרוק שינויים במדיות</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold cursor-pointer"
          >
            {isOpen ? "הסתר הודעות" : "פתח תיבה"}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="pt-3 border-t border-zinc-800 space-y-2.5">
          {unreadCount > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>סמן הכל כנקרא</span>
              </button>
            </div>
          )}

          {notifications.length === 0 ? (
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 text-center space-y-1">
              <Sparkles className="w-5 h-5 text-emerald-400 mx-auto" />
              <div className="text-xs font-bold text-zinc-300">
                ברוכים הבאים לתיבת ההודעות של Pulse Music!
              </div>
              <p className="text-[11px] text-zinc-500">
                כאן יופיעו התראות מיידיות כשמעריצים יסמנו לייק, יגיבו בעמוד או
                יחול שינוי במדיות שלך.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-xl border transition ${
                    n.is_read
                      ? "bg-zinc-950/60 border-zinc-800/70"
                      : "bg-zinc-950 border-emerald-500/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      {!n.is_read && (
                        <BellRing className="w-3.5 h-3.5 text-pink-400" />
                      )}
                      <span>{n.title}</span>
                    </span>
                    <span className="text-[10px] text-zinc-500" dir="ltr">
                      {new Date(n.created_at).toLocaleString("he-IL", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {n.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
