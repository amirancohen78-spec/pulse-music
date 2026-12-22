"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Sparkles,
  Upload,
  Loader2,
  Disc3,
  Wrench,
  Flame,
  Megaphone,
  PlusCircle,
  CheckCircle2,
  PenTool,
  Music,
  Sliders,
} from "lucide-react";
import SocialCopyGenerator from "./SocialCopyGenerator";

type CreatorRole = "lyricist" | "composer" | "producer";

interface AnalysisResult {
  overallScore: number;
  vibeSummary: string;
  referenceTracks: { title: string; similarityReason: string }[];
  improvements: { timestamp: string; area: string; suggestion: string }[];
  catchyHooks: {
    timestamp: string;
    hookTitle: string;
    whyItWorks: string;
    videoIdea: string;
  }[];
  marketingPlan: {
    targetAudience: string;
    visualConcept: string;
    launchSteps: string[];
  };
}

interface AiStudioAnalyzerProps {
  artistId: string;
  artistName: string;
  artistSlug: string;
  onCampaignCreated?: () => void;
  isPublicPreview?: boolean;
}

export default function AiStudioAnalyzer({
  artistId,
  artistName,
  artistSlug,
  onCampaignCreated,
  isPublicPreview = false,
}: AiStudioAnalyzerProps) {
  const [role, setRole] = useState<CreatorRole>("lyricist");
  const [lyricsText, setLyricsText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [genre, setGenre] = useState("");
  const [notes, setNotes] = useState("");
  const [statusText, setStatusText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [createdHooks, setCreatedHooks] = useState<Record<string, boolean>>({});
  const [errorMsg, setErrorMsg] = useState("");
  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setAnalysis(null);

    if (role === "lyricist" && !lyricsText.trim()) {
      setErrorMsg("הדבק או כתוב את מילות השיר לפני הניתוח");
      return;
    }

    if (role !== "lyricist" && !file) {
      setErrorMsg("בחר קובץ סקיצה (MP3 / WAV) להעלאה");
      return;
    }

    setAnalyzing(true);

    try {
      let audioUrl: string | null = null;

      if (role !== "lyricist" && file) {
        setStatusText("מעלה את הסקיצה לאולפן הענן...");
        const fileExt = file.name.split(".").pop() || "mp3";
        const filePath = `${artistId}/${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("sketches")
          .upload(filePath, file, { upsert: true });

        if (uploadError) {
          throw new Error("שגיאה בהעלאת הקובץ: " + uploadError.message);
        }

        const { data: publicUrlData } = supabase.storage
          .from("sketches")
          .getPublicUrl(filePath);

        audioUrl = publicUrlData.publicUrl;

        if (!isPublicPreview) {
          await supabase
            .from("artists")
            .update({ hook_preview_url: audioUrl })
            .eq("id", artistId);
        }
      }

      setStatusText(
        role === "lyricist"
          ? "ה-AI קורא את המילים ובונה ייעוץ הלחנה, הפקה ושיווק..."
          : "ה-AI מאזין לרצועה, מאתר להיטים דומים ובונה אסטרטגיה...",
      );

      const res = await fetch("/api/analyze-sketch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorRole: role,
          audioUrl,
          lyricsText: role === "lyricist" ? lyricsText : null,
          songTitle: artistName,
          genre,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "הניתוח נכשל");
      }

      setAnalysis(data.analysis);

      if (!isPublicPreview) {
        await supabase.from("ai_analyses").insert({
          artist_id: artistId,
          song_name:
            role === "lyricist"
              ? "טקסט שיר (כותב מילים)"
              : file?.name || "סקיצה",
          audio_url: audioUrl,
          analysis_data: data.analysis,
        });
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "אירעה שגיאה");
    } finally {
      setAnalyzing(false);
      setStatusText("");
    }
  };

  const handleTurnHookIntoCampaign = async (
    hookTitle: string,
    timestamp: string,
  ) => {
    const randomCode = `tiktok_${crypto.randomUUID().slice(0, 5)}`;
    const origin = typeof window !== "undefined" ? window.location.origin : "";

    const { error } = await supabase.from("campaigns").insert({
      artist_id: artistId,
      code: randomCode,
      source: "tiktok",
      hook_label: `${hookTitle} (${timestamp})`,
      target_url: `${origin}/${artistSlug}`,
    });

    if (!error) {
      setCreatedHooks((prev) => ({ ...prev, [hookTitle]: true }));
      if (onCampaignCreated) onCampaignCreated();
    }
  };
  const roles = [
    {
      id: "lyricist" as CreatorRole,
      title: "כותב מילים",
      desc: "העלאת טקסט וקבלת ייעוץ להלחנה, הפקה, עיבוד ושיווק",
      icon: PenTool,
    },
    {
      id: "composer" as CreatorRole,
      title: "מלחין",
      desc: "ניתוח סקיצת שיר, שיפורים, להיטים דומים ושיווק",
      icon: Music,
    },
    {
      id: "producer" as CreatorRole,
      title: "מפיק ומעבד",
      desc: "ניתוח הפקה, סאונד, דינמיקה, להיטים דומים והפצה",
      icon: Sliders,
    },
  ];

  return (
    <div
      className="rounded-3xl bg-gradient-to-b from-purple-950/30 via-zinc-900 to-zinc-900 border border-purple-500/30 p-5 md:p-6 space-y-6 text-right"
      dir="rtl"
    >
      <div className="flex items-center gap-2.5">
        <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-white">
            אולפן AI ליוצרים — בחר את התפקיד שלך
          </h2>
          <p className="text-xs text-zinc-400">
            בחר קטגוריה כדי לקבל הכוונה מדויקת ליצירה, לשיפור השיר ולשיווק מנצח
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {roles.map((r) => {
          const Icon = r.icon;
          const active = role === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setRole(r.id);
                setAnalysis(null);
                setErrorMsg("");
              }}
              className={`p-4 rounded-2xl border text-right transition cursor-pointer flex flex-col gap-1.5 ${
                active
                  ? "bg-purple-600/20 border-purple-400 shadow-lg shadow-purple-500/10"
                  : "bg-zinc-950/80 border-zinc-800 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon
                  className={`w-4 h-4 ${active ? "text-purple-300" : "text-zinc-400"}`}
                />
                <span
                  className={`font-bold text-sm ${active ? "text-white" : "text-zinc-300"}`}
                >
                  {r.title}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                {r.desc}
              </p>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleAnalyze} className="space-y-4">
        {role === "lyricist" ? (
          <div>
            <label className="block text-xs text-zinc-300 mb-1.5 font-medium">
              הדבק או כתוב כאן את מילות השיר (בית, פזמון או רעיון):
            </label>
            <textarea
              rows={5}
              value={lyricsText}
              onChange={(e) => setLyricsText(e.target.value)}
              placeholder="כתוב כאן את הטקסט של השיר..."
              className="w-full p-3.5 rounded-2xl bg-zinc-950 border border-purple-500/30 text-sm text-white leading-relaxed"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs text-zinc-300 mb-1.5 font-medium">
              העלה קובץ אודיו (
              {role === "composer" ? "סקיצת לחן ושירה" : "רצועת הפקה ועיבוד"} -
              MP3 / WAV)
            </label>
            <label className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-zinc-950 border border-dashed border-purple-500/40 hover:border-purple-400 text-xs text-zinc-300 cursor-pointer transition">
              <Upload className="w-4 h-4 text-purple-400 shrink-0" />
              <span className="truncate">
                {file ? file.name : "בחר קובץ אודיו מהמכשיר..."}
              </span>
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-300 mb-1.5 font-medium">
              ז׳אנר / סגנון מבוקש (אופציונלי)
            </label>
            <input
              type="text"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="לדוגמה: פופ ים-תיכוני / היפ-הופ / בלדה..."
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-300 mb-1.5 font-medium">
              הערות או במה תרצה להתמקד (אופציונלי)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="לדוגמה: מחפש כיוון לפזמון / איך להפיץ בטיקטוק..."
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-between flex-wrap gap-3">
          <span className="text-xs text-purple-300">{statusText}</span>
          <button
            type="submit"
            disabled={analyzing}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-l from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-600/20 transition cursor-pointer disabled:opacity-50"
          >
            {analyzing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {analyzing
                ? "ה-AI מעבד את הבקשה..."
                : role === "lyricist"
                  ? "קבל ייעוץ הלחנה, הפקה ושיווק"
                  : "נתח שיר ובנה תוכנית הצלחה"}
            </span>
          </button>
        </div>
      </form>
      {analysis && (
        <div className="space-y-5 pt-4 border-t border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
            <div className="space-y-1 max-w-2xl">
              <div className="text-xs font-bold text-purple-400">
                {role === "lyricist" ? "הכוונה להלחנה והפקה" : "אבחון A&R כללי"}
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">
                {analysis.vibeSummary}
              </p>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center">
              <div className="text-[11px] text-emerald-300">פוטנציאל הצלחה</div>
              <div className="text-2xl font-black text-emerald-400">
                {analysis.overallScore}/100
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Disc3 className="w-4 h-4 text-sky-400" />
              <span>להיטים דומים להשראה והשוואה</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {analysis.referenceTracks.map((track, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1"
                >
                  <div className="font-bold text-sm text-sky-300">
                    {track.title}
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {track.similarityReason}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-400" />
              <span>
                {role === "lyricist"
                  ? "המלצות להלחנה, עיבוד וחיזוק הטקסט"
                  : "איפה ואיך לשפר את השיר לפני ההוצאה"}
              </span>
            </h3>
            <div className="space-y-2">
              {analysis.improvements.map((imp, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-start gap-3"
                >
                  <span
                    dir="ltr"
                    className="px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-mono shrink-0"
                  >
                    {imp.timestamp}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-amber-300">
                      {imp.area}
                    </div>
                    <p className="text-xs text-zinc-300 mt-0.5 leading-relaxed">
                      {imp.suggestion}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-pink-400" />
              <span>רגעי שיא / שורות מחץ לשיווק ברשתות (Hooks)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analysis.catchyHooks.map((hook, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-zinc-950 border border-pink-500/20 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-pink-300">
                        {hook.hookTitle}
                      </span>
                      <span
                        dir="ltr"
                        className="px-2 py-0.5 rounded bg-pink-500/10 text-pink-400 text-xs font-mono"
                      >
                        {hook.timestamp}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300">{hook.whyItWorks}</p>
                    <p className="text-xs text-zinc-400 bg-zinc-900 p-2 rounded-xl">
                      <strong className="text-zinc-200">רעיון לסרטון: </strong>
                      {hook.videoIdea}
                    </p>
                  </div>

                  {!isPublicPreview && (
                    <button
                      type="button"
                      disabled={createdHooks[hook.hookTitle]}
                      onClick={() =>
                        handleTurnHookIntoCampaign(
                          hook.hookTitle,
                          hook.timestamp,
                        )
                      }
                      className="w-full py-2 px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                    >
                      {createdHooks[hook.hookTitle] ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>נוצר קישור מעקב בטבלת הקמפיינים!</span>
                        </>
                      ) : (
                        <>
                          <PlusCircle className="w-4 h-4" />
                          <span>הפוך לקישור מעקב (A/B Test)</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-emerald-400" />
              <span>אסטרטגיית שיווק והפצה להצלחת השיר</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-zinc-900 space-y-1">
                <div className="font-bold text-emerald-300">קהל יעד מדויק:</div>
                <p className="text-zinc-300 leading-relaxed">
                  {analysis.marketingPlan.targetAudience}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-zinc-900 space-y-1">
                <div className="font-bold text-emerald-300">
                  קונספט ויזואלי מומלץ:
                </div>
                <p className="text-zinc-300 leading-relaxed">
                  {analysis.marketingPlan.visualConcept}
                </p>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-900 text-xs space-y-1.5">
              <div className="font-bold text-emerald-300">צעדים לביצוע:</div>
              <ul className="list-disc list-inside space-y-1 text-zinc-300">
                {analysis.marketingPlan.launchSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
              <SocialCopyGenerator
                artistName={artistName}
                artistSlug={artistSlug}
                targetAudience={analysis.marketingPlan.targetAudience}
                hookTitle={analysis.catchyHooks[0]?.hookTitle}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
