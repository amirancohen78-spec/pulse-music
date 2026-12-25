"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Heart, Send, Check, Trash2, MessageSquareHeart } from "lucide-react";

export interface FanMessage {
  id: string;
  fan_name: string;
  message: string;
  is_approved: boolean;
  created_at: string;
}

interface FanWallProps {
  artistId: string;
  artistName: string;
  accentHex?: string;
  isAdminMode?: boolean;
}

export const FanWall: React.FC<FanWallProps> = ({
  artistId,
  artistName,
  accentHex = "#10b981",
  isAdminMode = false,
}) => {
  const [messages, setMessages] = useState<FanMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [fanName, setFanName] = useState("");
  const [messageText, setMessageText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const refreshMessages = async () => {
    let query = supabase
      .from("fan_messages")
      .select("*")
      .eq("artist_id", artistId)
      .order("created_at", { ascending: false })
      .limit(30);

    if (!isAdminMode) {
      query = query.eq("is_approved", true);
    }

    const { data } = await query;
    setMessages((data as FanMessage[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    let query = supabase
      .from("fan_messages")
      .select("*")
      .eq("artist_id", artistId)
      .order("created_at", { ascending: false })
      .limit(30);

    if (!isAdminMode) {
      query = query.eq("is_approved", true);
    }

    query.then(({ data }) => {
      if (active) {
        setMessages((data as FanMessage[]) || []);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [artistId, isAdminMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fanName.trim() || !messageText.trim()) return;
    setSubmitting(true);

    const { error } = await supabase.from("fan_messages").insert({
      artist_id: artistId,
      fan_name: fanName.trim().slice(0, 40),
      message: messageText.trim().slice(0, 220),
      is_approved: false,
    });

    setSubmitting(false);
    if (!error) {
      setFanName("");
      setMessageText("");
      setSubmittedSuccess(true);
      setTimeout(() => setSubmittedSuccess(false), 5000);
    } else {
      alert("שגיאה בשליחת ההקדשה: " + error.message);
    }
  };

  const handleApprove = async (id: string) => {
    await supabase
      .from("fan_messages")
      .update({ is_approved: true })
      .eq("id", id);
    refreshMessages();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("fan_messages").delete().eq("id", id);
    refreshMessages();
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-2xl mx-auto bg-zinc-900/90 backdrop-blur-md text-white rounded-3xl border border-zinc-800 shadow-2xl p-6 space-y-5 text-right"
    >
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div>
          <span
            style={{
              backgroundColor: `${accentHex}20`,
              color: accentHex,
              borderColor: `${accentHex}45`,
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border mb-2"
          >
            <MessageSquareHeart className="w-3.5 h-3.5" />
            <span>
              {isAdminMode
                ? "ניהול קיר מעריצים (אישור הקדשות)"
                : "קיר אהבה והקדשות"}
            </span>
          </span>
          <h3 className="text-xl font-extrabold tracking-tight">
            {isAdminMode
              ? "הקדשות שנשלחו אליך מהקהל"
              : `מה הקהל כותב על ${artistName}`}
          </h3>
        </div>
      </div>

      {!isAdminMode && (
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              maxLength={40}
              placeholder="השם שלך..."
              value={fanName}
              onChange={(e) => setFanName(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-600"
            />
            <input
              type="text"
              required
              maxLength={220}
              placeholder={`כתוב הקדשה קצרה ל-${artistName} על השיר...`}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="sm:col-span-2 px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-600"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            {submittedSuccess ? (
              <span className="text-xs font-bold text-emerald-400">
                תודה! ההקדשה נשלחה ותפורסם מיד לאחר אישור האמן ❤️
              </span>
            ) : (
              <span className="text-[11px] text-zinc-500">
                ההקדשות מוצגות בעמוד לאחר אישור קצר
              </span>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: accentHex }}
              className="px-4 py-2 rounded-xl text-zinc-950 font-bold text-xs flex items-center gap-1.5 transition hover:opacity-90 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? "שולח..." : "שלח הקדשה"}</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="text-center py-6 text-xs text-zinc-500">
          טוען הקדשות...
        </div>
      ) : messages.length === 0 ? (
        <div className="text-center py-6 text-xs text-zinc-400 bg-zinc-950/60 rounded-2xl border border-zinc-800/80">
          {isAdminMode
            ? "עדיין לא התקבלו הקדשות ממעריצים."
            : "תהיו הראשונים להשאיר הקדשה מרגשת על השיר! 🎶"}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`p-4 rounded-2xl border space-y-2 flex flex-col justify-between ${
                msg.is_approved
                  ? "bg-zinc-950/80 border-zinc-800"
                  : "bg-amber-950/20 border-amber-500/40"
              }`}
            >
              <p className="text-sm text-zinc-200 leading-relaxed">
                &ldquo;{msg.message}&rdquo;
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-zinc-800/70">
                <span className="text-xs font-bold flex items-center gap-1.5 text-zinc-400">
                  <Heart
                    className="w-3.5 h-3.5 fill-current"
                    style={{ color: accentHex }}
                  />
                  <span>{msg.fan_name}</span>
                </span>

                {isAdminMode && (
                  <div className="flex items-center gap-1.5">
                    {!msg.is_approved && (
                      <button
                        type="button"
                        onClick={() => handleApprove(msg.id)}
                        title="אשר והצג בעמוד"
                        className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>אשר</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(msg.id)}
                      title="מחק הקדשה"
                      className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
