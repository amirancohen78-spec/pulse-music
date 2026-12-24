"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Inbox,
  CheckCheck,
  RefreshCw,
  BellRing,
  Sparkles,
  Trash2,
} from "lucide-react";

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
          event: "*",
          schema: "public",
          table: "artist_notifications",
          filter: `artist_id=eq.${artistId}`,
        },
        () => {
          void loadNotifications();
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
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

  const handleDeleteOne = async (id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
    await supabase.from("artist_notifications").delete().eq("id", id);
  };

  const handleDeleteAll = async () => {
    if (notifications.length === 0) return;
    setNotifications([]);
    await supabase
      .from("artist_notifications")
      .delete()
      .eq("artist_id", artistId);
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
    <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-2.5 text-right"
        >
          <div className="relative rounded-xl bg-emerald-500/15 p-2 text-emerald-400">
            <Inbox className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 rounded-full bg-pink-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                {unreadCount}
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <span>תיבת דואר נכנס והתראות (Pulse Inbox)</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-pink-500/20 px-2 py-0.5 text-[11px] text-pink-300">
                  {unreadCount} חדשות
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400">
              התראות חיות על לייקים, תגובות בעמוד, עדכוני מערכת ושינויים במדיות
            </p>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCheckMediaUpdates}
            disabled={checkingMedia}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-zinc-700 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${checkingMedia ? "animate-spin" : ""}`}
            />
            <span>סרוק שינויים במדיות</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="cursor-pointer rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-400"
          >
            {isOpen ? "הסתר הודעות" : "פתח תיבה"}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="space-y-2.5 border-t border-zinc-800 pt-3">
          {notifications.length > 0 && (
            <div className="flex items-center justify-between gap-3">
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs text-emerald-400 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>סמן הכל כנקרא</span>
                </button>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={handleDeleteAll}
                className="inline-flex cursor-pointer items-center gap-1 text-xs text-red-400 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>נקה הכל</span>
              </button>
            </div>
          )}

          {notifications.length === 0 ? (
            <div className="space-y-1 rounded-xl border border-zinc-800/80 bg-zinc-950 p-4 text-center">
              <Sparkles className="mx-auto h-5 w-5 text-emerald-400" />
              <div className="text-xs font-bold text-zinc-300">
                ברוכים הבאים לתיבת ההודעות של Pulse Music!
              </div>
              <p className="text-[11px] text-zinc-500">
                כאן יופיעו התראות מיידיות כשמעריצים יסמנו לייק, יגיבו בעמוד או
                יחול שינוי במדיות שלך.
              </p>
            </div>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3 transition ${
                    n.is_read
                      ? "border-zinc-800/70 bg-zinc-950/60"
                      : "border-emerald-500/40 bg-zinc-950"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                      {!n.is_read && (
                        <BellRing className="h-3.5 w-3.5 shrink-0 text-pink-400" />
                      )}
                      <span>{n.title}</span>
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[10px] text-zinc-500" dir="ltr">
                        {new Date(n.created_at).toLocaleString("he-IL", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteOne(n.id)}
                        title="מחק הודעה"
                        className="cursor-pointer rounded-lg p-1 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-300">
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
