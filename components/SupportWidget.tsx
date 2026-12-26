"use client";

import React, { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import {
  MessageSquareHeart,
  X,
  Send,
  Sparkles,
  UserCheck,
  Loader2,
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "ai" | "user";
  text: string;
  escalated?: boolean;
}

export const SupportWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [artistName, setArtistName] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "היי! 👋 אני מרכז התמיכה החכם של Pulse Music. אפשר לשאול אותי כל שאלה על עיצוב עמוד האמן, העלאת שירים ואקורדים, קודי QR, ארכיון, או לבקש עזרה בנושאי מנוי וביטול.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setUserId(user.id);
      setUserEmail(user.email || null);

      const { data: artist } = await supabase
        .from("artists")
        .select("artist_name")
        .eq("user_id", user.id)
        .maybeSingle();

      if (artist?.artist_name) {
        setArtistName(artist.artist_name);
      }
    });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  const sendMessage = async (textToSend: string, forceEscalate = false) => {
    const clean = textToSend.trim();
    if (!clean || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: "user",
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!forceEscalate) setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          userId,
          userEmail,
          artistName,
          forceEscalate,
        }),
      });
      const data = await res.json();

      const aiMsg: ChatMessage = {
        id: `ai_${Date.now()}`,
        sender: "ai",
        text:
          data?.reply ||
          "מצטער, נתקלתי בתקלה זמנית. נסה שוב או לחץ על העברה למנהל המערכת.",
        escalated: Boolean(data?.escalated),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          sender: "ai",
          text: "אירעה תקלה בחיבור לשרת. נסה שוב בעוד רגע.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };
  return (
    <div dir="rtl" className="fixed bottom-28 left-4 z-[9999]">
      {/* כפתור פתיחת מרכז התמיכה */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-emerald-500/40 text-white shadow-2xl shadow-emerald-500/15 transition hover:scale-105 cursor-pointer"
        >
          <MessageSquareHeart className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-extrabold">עזרה ותמיכה AI</span>
        </button>
      )}

      {/* חלון הצ'אט */}
      {isOpen && (
        <div className="w-[330px] sm:w-[370px] rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[520px]">
          {/* כותרת עליונה */}
          <div className="p-4 bg-gradient-to-l from-emerald-950/80 to-zinc-900 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  מרכז תמיכה והדרכה AI
                </h3>
                <span className="text-[11px] text-emerald-400 block">
                  זמין 24/7 • מעביר פניות מנוי למנהל
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* גוף ההודעות */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs leading-relaxed">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.sender === "user" ? "items-start" : "items-end"
                }`}
              >
                <div
                  className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl whitespace-pre-line ${
                    m.sender === "user"
                      ? "bg-emerald-500 text-zinc-950 font-bold rounded-tr-sm"
                      : m.escalated
                        ? "bg-amber-500/15 border border-amber-500/40 text-amber-200 rounded-tl-sm"
                        : "bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-tl-sm"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-1.5 text-zinc-400 text-[11px]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                <span>בודק ומנסח תשובה...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* שאלות מהירות + העברה למנהל */}
          <div className="px-3 py-2 bg-zinc-900/70 border-t border-zinc-800/80 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => sendMessage("איך מעלים שיר ומוסיפים אקורדים?")}
              className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-300 cursor-pointer"
            >
              העלאת שיר ואקורדים
            </button>
            <button
              type="button"
              onClick={() => sendMessage("איך יוצרים קישור מעקב וקוד QR?")}
              className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-300 cursor-pointer"
            >
              קישורי מעקב ו-QR
            </button>
            <button
              type="button"
              onClick={() =>
                sendMessage(
                  "אשמח לעזרה בנושא מנוי / חיוב מול מנהל המערכת",
                  true,
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[11px] font-bold text-amber-300 cursor-pointer"
            >
              <UserCheck className="w-3 h-3" />
              <span>פנייה למנהל בנושא מנוי</span>
            </button>
          </div>

          {/* שורת הקלדה */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3 bg-zinc-950 border-t border-zinc-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="שאל כל שאלה או בקש עזרה..."
              className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
