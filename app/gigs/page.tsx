"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  Crown,
  Plus,
  MapPin,
  Calendar,
  Clock,
  Send,
  MessageSquare,
  Sparkles,
  X,
  Trash2,
  Search,
  AlertTriangle,
  Mic,
} from "lucide-react";
import { FeatureHelpButton } from "@/components/SmartFeatureAssistant";

interface GigReply {
  id: string;
  sender_name: string;
  sender_contact: string;
  message: string;
  created_at: string;
}

interface GigRequest {
  id: string;
  artist_id: string;
  artist_name: string;
  instrument: string;
  gig_date: string;
  start_time: string;
  end_time: string;
  location: string;
  contact_info: string;
  notes?: string;
  gig_replies?: GigReply[];
}

const INSTRUMENTS = [
  "הכל",
  "גיטרה בס",
  "תופים",
  "גיטרה חשמלית",
  "קלידים / פסנתר",
  "זמר / זמרת",
  "כלי נשיפה / מיתר",
  "אחר",
];

type GigUrgency = "regular" | "emergency" | "remote";

function parseGigBadge(notes?: string): {
  type: GigUrgency;
  cleanNotes: string;
} {
  if (!notes) return { type: "regular", cleanNotes: "" };
  if (notes.startsWith("[EMERGENCY]")) {
    return {
      type: "emergency",
      cleanNotes: notes.replace("[EMERGENCY]", "").trim(),
    };
  }
  if (notes.startsWith("[REMOTE]")) {
    return { type: "remote", cleanNotes: notes.replace("[REMOTE]", "").trim() };
  }
  return { type: "regular", cleanNotes: notes };
}

export default function GigsBoardPage() {
  const [gigs, setGigs] = useState<GigRequest[]>([]);
  const [filterInst, setFilterInst] = useState("הכל");
  const [filterCity, setFilterCity] = useState("");
  const [filterUrgency, setFilterUrgency] = useState<
    "all" | "emergency" | "remote"
  >("all");

  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState("מוזיקאי ב-Pulse");
  const [isPro, setIsPro] = useState(false);

  const [showNewModal, setShowNewModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [replyGig, setReplyGig] = useState<GigRequest | null>(null);

  const [form, setForm] = useState({
    instrument: "גיטרה בס",
    gig_date: "",
    start_time: "20:30",
    end_time: "23:30",
    location: "",
    contact_info: "",
    notes: "",
    urgency: "regular" as GigUrgency,
  });

  const [replyForm, setReplyForm] = useState({
    sender_name: "",
    sender_contact: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const loadGigs = async () => {
    const { data } = await supabase
      .from("gig_requests")
      .select("*, gig_replies(*)")
      .order("gig_date", { ascending: true });

    if (!data) return;

    const now = new Date();
    const activeGigs: GigRequest[] = [];
    const expiredIds: string[] = [];

    for (const gig of data as GigRequest[]) {
      const gigDateTime = new Date(
        `${gig.gig_date}T${gig.start_time || "23:59"}:00`,
      );
      if (!isNaN(gigDateTime.getTime()) && gigDateTime <= now) {
        expiredIds.push(gig.id);
      } else {
        activeGigs.push(gig);
      }
    }

    setGigs(activeGigs);

    if (expiredIds.length > 0) {
      void supabase.from("gig_requests").delete().in("id", expiredIds);
    }
  };

  const handleDeleteGig = async (gigId: string) => {
    if (!window.confirm("למחוק את המודעה הזו מלוח הנגנים?")) return;
    const { error } = await supabase
      .from("gig_requests")
      .delete()
      .eq("id", gigId);
    if (!error) {
      setGigs((prev) => prev.filter((g) => g.id !== gigId));
    } else {
      alert("שגיאה במחיקת המודעה: " + error.message);
    }
  };

  useEffect(() => {
    let active = true;
    async function init() {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      let userIsPro = false;

      if (user && active) {
        setUserId(user.id);
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, plan_tier, role")
          .eq("id", user.id)
          .maybeSingle();

        const name =
          profile?.full_name?.trim() ||
          user.email?.split("@")[0] ||
          "אמן ב-Pulse";
        setUserName(name);
        setReplyForm((prev) => ({
          ...prev,
          sender_name: name,
          sender_contact: user.email || "",
        }));

        userIsPro =
          profile?.plan_tier === "pro" ||
          profile?.role === "admin" ||
          user.email === "amirancohen78@gmail.com";
        setIsPro(userIsPro);
      }

      if (active) {
        await loadGigs();
        if (typeof window !== "undefined") {
          const sp = new URLSearchParams(window.location.search);
          if (sp.get("newGig") === "1") {
            setForm((prev) => ({
              ...prev,
              gig_date: sp.get("date") || prev.gig_date,
              start_time: sp.get("time") || prev.start_time,
              location: sp.get("location") || prev.location,
            }));
            if (userIsPro) {
              setShowNewModal(true);
            } else {
              setShowUpgradeModal(true);
            }
          }
        }
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleOpenPost = () => {
    if (!userId) {
      alert("יש להתחבר לחשבון כדי לפרסם מודעה.");
      return;
    }
    if (!isPro) {
      setShowUpgradeModal(true);
      return;
    }
    setShowNewModal(true);
  };

  const handleCreateGig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !isPro) return;
    setSubmitting(true);

    const prefix =
      form.urgency === "emergency"
        ? "[EMERGENCY] "
        : form.urgency === "remote"
          ? "[REMOTE] "
          : "";

    const { error } = await supabase.from("gig_requests").insert({
      artist_id: userId,
      artist_name: userName,
      instrument: form.instrument,
      gig_date: form.gig_date,
      start_time: form.start_time,
      end_time: form.end_time,
      location: form.location,
      contact_info: form.contact_info,
      notes: `${prefix}${form.notes.trim()}`.trim(),
    });

    setSubmitting(false);
    if (!error) {
      setShowNewModal(false);
      setForm({
        instrument: "גיטרה בס",
        gig_date: "",
        start_time: "20:30",
        end_time: "23:30",
        location: "",
        contact_info: "",
        notes: "",
        urgency: "regular",
      });
      await loadGigs();
    } else {
      alert("שגיאה בפרסום המודעה: " + error.message);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyGig) return;
    setSubmitting(true);
    const { error } = await supabase.from("gig_replies").insert({
      gig_id: replyGig.id,
      ...replyForm,
    });
    setSubmitting(false);
    if (!error) {
      setReplyGig(null);
      setReplyForm((prev) => ({ ...prev, message: "" }));
      await loadGigs();
    } else {
      alert("שגיאה בשליחת ההודעה: " + error.message);
    }
  };

  const filteredGigs = gigs.filter((g) => {
    if (filterInst !== "הכל" && g.instrument !== filterInst) return false;
    if (
      filterCity.trim() &&
      !g.location.toLowerCase().includes(filterCity.trim().toLowerCase())
    ) {
      return false;
    }
    const { type } = parseGigBadge(g.notes);
    if (filterUrgency === "emergency" && type !== "emergency") return false;
    if (filterUrgency === "remote" && type !== "remote") return false;
    return true;
  });
  return (
    <main
      dir="rtl"
      className="min-h-screen bg-zinc-950 text-white px-4 py-8 text-right pb-28"
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 mb-2">
              <Sparkles className="w-3.5 h-3.5" /> קהילת המוזיקאים של Pulse
              Music
            </span>
            <h1 className="text-2xl sm:text-3xl font-black">
              לוח דרושים לנגנים, הקלטות והחלפות חירום
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black">
                לוח דרושים לנגנים, הקלטות והחלפות חירום
              </h1>
              <FeatureHelpButton featureId="gigs_board" />
            </div>

            <p className="text-sm text-zinc-400 mt-1">
              מנויי PRO מפרסמים מודעות להופעות, החלפות ברגע האחרון והקלטות • כל
              הנגנים מגיבים בחינם
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenPost}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-l from-purple-600 to-emerald-500 text-zinc-950 font-black text-sm shadow-lg cursor-pointer hover:opacity-90 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>פרסם דרוש נגן (PRO)</span>
          </button>
        </div>

        {/* סרגל סינון */}
        <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-2.5" />
              <input
                type="text"
                placeholder="סנן לפי עיר או מועדון..."
                value={filterCity}
                onChange={(e) => setFilterCity(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pr-9 pl-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setFilterUrgency("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  filterUrgency === "all"
                    ? "bg-zinc-200 text-zinc-950"
                    : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white"
                }`}
              >
                כל הקריאות
              </button>
              <button
                type="button"
                onClick={() => setFilterUrgency("emergency")}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  filterUrgency === "emergency"
                    ? "bg-rose-600 text-white"
                    : "bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>החלפות חירום 🚨</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterUrgency("remote")}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  filterUrgency === "remote"
                    ? "bg-sky-500 text-zinc-950"
                    : "bg-sky-500/10 border border-sky-500/30 text-sky-300 hover:bg-sky-500/20"
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>הקלטות מרחוק 🎙️</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {INSTRUMENTS.map((inst) => (
              <button
                key={inst}
                type="button"
                onClick={() => setFilterInst(inst)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  filterInst === inst
                    ? "bg-emerald-500 text-zinc-950"
                    : "bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {inst}
              </button>
            ))}
          </div>
        </div>
        {filteredGigs.length === 0 ? (
          <div className="rounded-3xl bg-zinc-900/60 border border-zinc-800 p-10 text-center text-zinc-400 text-sm">
            לא נמצאו מודעות התואמות לסינון שבחרת. נסה לנקות את הסינון או לפרסם
            מודעה חדשה!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGigs.map((gig) => {
              const { type, cleanNotes } = parseGigBadge(gig.notes);
              return (
                <div
                  key={gig.id}
                  className={`rounded-3xl border p-5 space-y-4 flex flex-col justify-between transition ${
                    type === "emergency"
                      ? "bg-gradient-to-b from-rose-950/30 to-zinc-900 border-rose-500/50"
                      : type === "remote"
                        ? "bg-gradient-to-b from-sky-950/25 to-zinc-900 border-sky-500/40"
                        : "bg-zinc-900 border-zinc-800"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold">
                          דרוש/ה: {gig.instrument}
                        </span>
                        {type === "emergency" && (
                          <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-black animate-pulse">
                            🚨 החלפת חירום!
                          </span>
                        )}
                        {type === "remote" && (
                          <span className="px-2.5 py-1 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[11px] font-extrabold">
                            🎙️ הקלטה מרחוק
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-400 font-bold">
                          ע״י {gig.artist_name}
                        </span>
                        {userId === gig.artist_id && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteGig(gig.id)}
                            title="מחק מודעה"
                            className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-zinc-300 bg-zinc-950 p-3 rounded-2xl border border-zinc-800">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-purple-400" />
                        <span>{gig.gig_date}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-emerald-400" />
                        <span>
                          {gig.start_time} - {gig.end_time}
                        </span>
                      </div>
                      <div className="col-span-2 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        <span>{gig.location}</span>
                      </div>
                    </div>

                    {cleanNotes && (
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {cleanNotes}
                      </p>
                    )}

                    {gig.gig_replies && gig.gig_replies.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-zinc-800">
                        <span className="text-[11px] font-bold text-zinc-400">
                          תגובות ({gig.gig_replies.length}):
                        </span>
                        {gig.gig_replies.map((rep) => (
                          <div
                            key={rep.id}
                            className="rounded-xl bg-zinc-950 p-2.5 text-xs border border-zinc-800/80"
                          >
                            <div className="flex justify-between font-bold text-emerald-300">
                              <span>{rep.sender_name}</span>
                              <span className="text-[10px] text-zinc-400">
                                {rep.sender_contact}
                              </span>
                            </div>
                            <p className="text-zinc-300 mt-1">{rep.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-zinc-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400 truncate">
                      קשר: {gig.contact_info}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyGig(gig)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-extrabold text-white cursor-pointer shrink-0"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                      <span>הגב / צור דיאלוג</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {showNewModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <form
              onSubmit={handleCreateGig}
              className="w-full max-w-lg rounded-3xl bg-zinc-900 border border-zinc-800 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h2 className="text-lg font-extrabold flex items-center gap-2 text-amber-300">
                  <Crown className="w-5 h-5" /> פרסום מודעת דרוש נגן (PRO)
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="p-1.5 rounded-lg bg-zinc-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <span className="block text-zinc-400 mb-1.5 font-bold">
                    סוג הקריאה
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "regular", label: "הופעה רגילה 🎸" },
                      { id: "emergency", label: "החלפת חירום 🚨" },
                      { id: "remote", label: "הקלטה מרחוק 🎙️" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setForm({ ...form, urgency: opt.id as GigUrgency })
                        }
                        className={`py-2 px-2 rounded-xl font-bold border text-center cursor-pointer transition ${
                          form.urgency === opt.id
                            ? "bg-emerald-500 text-zinc-950 border-emerald-400"
                            : "bg-zinc-950 text-zinc-300 border-zinc-800"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-zinc-400 mb-1 font-bold">
                    כלי נגינה מבוקש
                  </span>
                  <select
                    value={form.instrument}
                    onChange={(e) =>
                      setForm({ ...form, instrument: e.target.value })
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-white"
                  >
                    {INSTRUMENTS.filter((i) => i !== "הכל").map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="block text-zinc-400 mb-1 font-bold">
                    תאריך ההופעה / הקלטה
                  </span>
                  <input
                    type="date"
                    required
                    value={form.gig_date}
                    onChange={(e) =>
                      setForm({ ...form, gig_date: e.target.value })
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-white"
                  />
                </div>
                <div>
                  <span className="block text-zinc-400 mb-1 font-bold">
                    משעה
                  </span>
                  <input
                    type="time"
                    required
                    value={form.start_time}
                    onChange={(e) =>
                      setForm({ ...form, start_time: e.target.value })
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-white"
                  />
                </div>
                <div>
                  <span className="block text-zinc-400 mb-1 font-bold">
                    עד שעה
                  </span>
                  <input
                    type="time"
                    required
                    value={form.end_time}
                    onChange={(e) =>
                      setForm({ ...form, end_time: e.target.value })
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-zinc-400 mb-1 font-bold">
                    מיקום / מועדון / עיר
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="למשל: בארבי תל אביב / הקלטה מהבית"
                    value={form.location}
                    onChange={(e) =>
                      setForm({ ...form, location: e.target.value })
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-zinc-400 mb-1 font-bold">
                    פרטי יצירת קשר
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="050-0000000 או @artist"
                    value={form.contact_info}
                    onChange={(e) =>
                      setForm({ ...form, contact_info: e.target.value })
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-zinc-400 mb-1 font-bold">
                    פרטים נוספים
                  </span>
                  <textarea
                    rows={2}
                    placeholder="הופעה מקורית בתשלום מלא..."
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-sm cursor-pointer"
              >
                {submitting ? "מפרסם..." : "פרסם מודעה בלוח הנגנים"}
              </button>
            </form>
          </div>
        )}
        {showUpgradeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-3xl bg-zinc-900 border border-amber-500/40 p-6 text-center space-y-4">
              <Crown className="w-10 h-10 text-amber-400 mx-auto" />
              <h2 className="text-xl font-black text-white">
                פרסום מודעות זמין למנויי PRO בלבד
              </h2>
              <p className="text-xs text-zinc-300 leading-relaxed">
                כמשתמש רשום תוכל להגיב לכל מודעה בחינם. כדי לפרסם קריאות לנגנים,
                שדרג למנוי PRO.
              </p>
              <div className="flex gap-2 pt-2">
                <Link
                  href="/settings"
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-black text-xs"
                >
                  שדרג ל-PRO עכשיו
                </Link>
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-800 text-xs font-bold cursor-pointer"
                >
                  סגור
                </button>
              </div>
            </div>
          </div>
        )}

        {replyGig && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <form
              onSubmit={handleSendReply}
              className="w-full max-w-md rounded-3xl bg-zinc-900 border border-zinc-800 p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h2 className="text-base font-extrabold">
                  תגובה ל-{replyGig.artist_name} ({replyGig.instrument})
                </h2>
                <button
                  type="button"
                  onClick={() => setReplyGig(null)}
                  className="p-1.5 rounded-lg bg-zinc-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <span className="block text-zinc-400 mb-1 font-bold">
                    השם שלך
                  </span>
                  <input
                    type="text"
                    required
                    value={replyForm.sender_name}
                    onChange={(e) =>
                      setReplyForm({
                        ...replyForm,
                        sender_name: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-white"
                  />
                </div>
                <div>
                  <span className="block text-zinc-400 mb-1 font-bold">
                    טלפון / אימייל לחזרה
                  </span>
                  <input
                    type="text"
                    required
                    value={replyForm.sender_contact}
                    onChange={(e) =>
                      setReplyForm({
                        ...replyForm,
                        sender_contact: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-white"
                  />
                </div>
                <div>
                  <span className="block text-zinc-400 mb-1 font-bold">
                    הודעה לאמן
                  </span>
                  <textarea
                    rows={3}
                    required
                    placeholder="היי! אני פנוי בתאריך הזה..."
                    value={replyForm.message}
                    onChange={(e) =>
                      setReplyForm({ ...replyForm, message: e.target.value })
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? "שולח..." : "שלח הודעה ופתח דיאלוג"}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
