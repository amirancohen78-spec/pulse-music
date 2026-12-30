"use client";

import React, { useState } from "react";
import {
  Target,
  Upload,
  Loader2,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  X,
} from "lucide-react";
import type {
  MakeoverDspProfile,
  MakeoverSourceTrack,
} from "@/lib/makeoverPresets";

export interface ReferenceMatchBand {
  band: string;
  beforeNote: string;
  afterNote: string;
  deltaDb: number;
}

export interface ReferenceMatchResult {
  referenceLabel: string;
  comparison: {
    userLufs: string;
    targetLufs: string;
    tonalShiftHe: string;
    punchDeltaHe: string;
    loudnessDeltaHe: string;
    summaryHe: string;
    bands: ReferenceMatchBand[];
  };
  dspProfile: MakeoverDspProfile;
  modelUsed?: string;
}

const COMMERCIAL_GENRE_TARGETS = [
  { id: "pop", label: "פופ רדיו מודרני (-9 LUFS)", value: "Modern Pop Radio (-9 LUFS)" },
  { id: "hiphop", label: "היפ-הופ / טראפ קלאב (-8 LUFS)", value: "Hip-Hop / Trap Club (-8 LUFS)" },
  { id: "indie", label: "אינדי / אקוסטי חם (-12 LUFS)", value: "Warm Indie / Acoustic (-12 LUFS)" },
  { id: "edm", label: "אלקטרוני / פסטיבל (-7 LUFS)", value: "Electronic Festival (-7 LUFS)" },
  { id: "lofi", label: "לו-פיי צ׳יל (-13.5 LUFS)", value: "Lo-Fi Chill (-13.5 LUFS)" },
  { id: "mizrahi", label: "ים-תיכוני / פופ ישראלי (-9.5 LUFS)", value: "Mediterranean Israeli Pop (-9.5 LUFS)" },
];

interface ReferenceTrackMatcherProps {
  sourceTrack: MakeoverSourceTrack | null;
  onApplyMatchedDsp: (result: ReferenceMatchResult) => void;
}

export default function ReferenceTrackMatcher({
  sourceTrack,
  onApplyMatchedDsp,
}: ReferenceTrackMatcherProps) {
  const [mode, setMode] = useState<"upload" | "genre">("genre");
  const [refFile, setRefFile] = useState<File | null>(null);
  const [genreTarget, setGenreTarget] = useState(
    COMMERCIAL_GENRE_TARGETS[0].value,
  );
  const [matching, setMatching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ReferenceMatchResult | null>(null);

  const handleRunMatch = async () => {
    if (!sourceTrack) {
      setErrorMsg("יש להעלות או לבחור שיר משלך לפני השוואה מול רפרנס.");
      return;
    }
    if (mode === "upload" && !refFile) {
      setErrorMsg("בחר קובץ רפרנס קצר או עבור ללשונית יעד ז׳אנר מסחרי.");
      return;
    }

    setErrorMsg(null);
    setMatching(true);

    try {
      const formData = new FormData();
      formData.append("title", sourceTrack.title);
      formData.append("genreTarget", genreTarget);

      if (sourceTrack.kind === "upload" && sourceTrack.file) {
        formData.append("userAudio", sourceTrack.file);
      } else {
        formData.append("userAudioUrl", sourceTrack.audioUrl);
      }

      if (mode === "upload" && refFile) {
        formData.append("referenceAudio", refFile);
      }

      const res = await fetch("/api/reference-match", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as ReferenceMatchResult & {
        error?: string;
      };
      if (!res.ok || !data.dspProfile) {
        throw new Error(data.error || "שגיאה בהתאמת המאסטרינג מול הרפרנס.");
      }

      setResult(data);
      onApplyMatchedDsp(data);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "שגיאה בהתאמת הרפרנס.",
      );
    } finally {
      setMatching(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-sky-500/30 bg-zinc-950/90 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-sky-500/15 text-sky-300 border border-sky-500/30">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-white">
              Reference Track Mastering Matcher
            </h4>
            <p className="text-[11px] text-zinc-400">
              השווה טון, פאנץ׳ ועוצמה (LUFS) מול שיר רפרנס מסחרי והחל התאמת DSP
              אוטומטית על ערוץ B
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setMode("genre")}
            className={`rounded-lg px-3 py-1 whitespace-nowrap transition cursor-pointer ${
              mode === "genre"
                ? "bg-sky-500 text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            יעד ז׳אנר מסחרי
          </button>
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`rounded-lg px-3 py-1 whitespace-nowrap transition cursor-pointer ${
              mode === "upload"
                ? "bg-emerald-500 text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            העלה טראק רפרנס
          </button>
        </div>
      </div>

      {mode === "genre" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {COMMERCIAL_GENRE_TARGETS.map((target) => {
            const active = genreTarget === target.value;
            return (
              <button
                key={target.id}
                type="button"
                onClick={() => setGenreTarget(target.value)}
                className={`rounded-xl border px-3 py-2.5 text-right text-xs font-bold transition cursor-pointer ${
                  active
                    ? "border-sky-400 bg-sky-500/15 text-white"
                    : "border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {target.label}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <label className="flex-1 flex items-center justify-between gap-2 rounded-xl border border-dashed border-sky-500/40 bg-zinc-900 hover:border-sky-400 px-4 py-3 text-xs cursor-pointer transition">
            <span className="flex items-center gap-2 text-zinc-200 truncate">
              <Upload className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="truncate">
                {refFile
                  ? refFile.name
                  : "בחר קובץ רפרנס קצר להשוואה (MP3 / WAV, עד 18MB)"}
              </span>
            </span>
            <span className="text-[10px] font-bold text-sky-300 whitespace-nowrap">
              {refFile ? "החלף" : "בחר"}
            </span>
            <input
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => setRefFile(e.target.files?.[0] || null)}
            />
          </label>
          {refFile && (
            <button
              type="button"
              onClick={() => setRefFile(null)}
              className="p-2.5 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-red-400 cursor-pointer"
              title="הסר קובץ רפרנס"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[11px] text-zinc-400">
          {result
            ? `הותאם מול: ${result.referenceLabel} · מופעל חי על ערוץ B`
            : sourceTrack
              ? "מוכן להשוואה מול השיר הטעון."
              : "העלה או בחר שיר למעלה כדי להפעיל השוואת רפרנס."}
        </span>

        <button
          type="button"
          disabled={!sourceTrack || matching}
          onClick={() => void handleRunMatch()}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-sky-500 to-emerald-500 hover:from-sky-400 hover:to-emerald-400 px-5 py-2 text-xs font-black text-zinc-950 whitespace-nowrap transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {matching ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>
            {matching ? "משווה ומכייל מאסטרינג..." : "השווה והתאם לערוץ B"}
          </span>
        </button>
      </div>

      {/* Visual Before / After Breakdown */}
      {result && (
        <div className="space-y-3 pt-3 border-t border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>פירוט לפני / אחרי (הוחל אוטומטית על ערוץ B)</span>
            </span>
            <div className="flex items-center gap-2 text-[11px] font-mono">
              <span
                dir="ltr"
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300"
              >
                לפני: {result.comparison.userLufs}
              </span>
              <span className="text-zinc-500">→</span>
              <span
                dir="ltr"
                className="rounded-lg border border-sky-500/30 bg-sky-500/15 px-2 py-0.5 text-sky-300 font-bold"
              >
                יעד: {result.comparison.targetLufs}
              </span>
            </div>
          </div>

          <p className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-xs text-zinc-200 leading-relaxed">
            {result.comparison.summaryHe}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            {result.comparison.bands.map((b) => {
              const barPct = Math.min(100, Math.abs(b.deltaDb / 9) * 100);
              const isBoost = b.deltaDb >= 0;
              return (
                <div
                  key={b.band}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-white">
                      {b.band}
                    </span>
                    <span
                      dir="ltr"
                      className={`font-mono text-[11px] font-bold ${
                        isBoost ? "text-emerald-400" : "text-amber-300"
                      }`}
                    >
                      {isBoost ? "+" : ""}
                      {b.deltaDb.toFixed(1)} dB
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      style={{ width: `${Math.max(8, barPct)}%` }}
                      className={`h-full rounded-full ${
                        isBoost ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                    />
                  </div>
                  <div className="space-y-1 text-[11px] leading-relaxed">
                    <p className="text-zinc-400">
                      <strong className="text-zinc-300">לפני: </strong>
                      {b.beforeNote}
                    </p>
                    <p className="text-sky-200">
                      <strong className="text-sky-300">אחרי: </strong>
                      {b.afterNote}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-2.5 text-zinc-300">
              <strong className="text-emerald-300 block mb-0.5">
                איזון טונאלי:
              </strong>
              {result.comparison.tonalShiftHe}
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-2.5 text-zinc-300">
              <strong className="text-purple-300 block mb-0.5">
                פאנץ׳ ודינמיקה:
              </strong>
              {result.comparison.punchDeltaHe}
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-2.5 text-zinc-300">
              <strong className="text-sky-300 block mb-0.5">
                עוצמה מורגשת:
              </strong>
              {result.comparison.loudnessDeltaHe}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
