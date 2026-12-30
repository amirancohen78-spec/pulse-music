"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  MapPin,
  Copy,
  Check,
  Sparkles,
  Loader2,
  Plus,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from "lucide-react";

export interface MatrixLine {
  text: string;
  time: number;
  endTime?: number;
}

interface LyricTimelineMatrixProps {
  audioUrl: string | null;
  linesList: string[];
  syncedLines: MatrixLine[];
  onChangeSyncedLines: (lines: MatrixLine[]) => void;
}

interface LyricAssistResult {
  detectedLanguage: "he" | "en";
  rhymes: { word: string; syllables: number }[];
  nextLines: { text: string; syllables: number; flowNote: string }[];
  tipHe: string;
}

function estimateSyllables(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  const words = clean.split(/\s+/).filter(Boolean);
  let total = 0;

  for (const w of words) {
    // Check if mostly Latin letters
    if (/[a-zA-Z]/.test(w)) {
      const stripped = w.toLowerCase().replace(/[^a-z]/g, "");
      if (stripped.length <= 3) {
        total += 1;
      } else {
        const groups = stripped
          .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
          .match(/[aeiouy]{1,2}/g);
        total += Math.max(1, groups ? groups.length : 1);
      }
    } else {
      // Hebrew heuristic: ~2 letters per spoken syllable on average
      const hebLetters = w.replace(/[^\u0590-\u05FF]/g, "");
      total += Math.max(1, Math.round(hebLetters.length / 2.2));
    }
  }
  return Math.max(1, total);
}

function formatSec(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

function parseTimeInput(raw: string): number | null {
  const clean = raw.trim();
  if (!clean) return null;
  if (clean.includes(":")) {
    const parts = clean.split(":");
    if (parts.length !== 2) return null;
    const mins = Number(parts[0]);
    const secs = Number(parts[1]);
    if (Number.isNaN(mins) || Number.isNaN(secs)) return null;
    return Math.max(0, mins * 60 + secs);
  }
  const num = Number(clean);
  return Number.isNaN(num) ? null : Math.max(0, num);
}

function TimeEditBox({
  valueSec,
  onCommit,
}: {
  valueSec: number;
  onCommit: (newSec: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  const commitValue = () => {
    if (draft === null) return;
    const parsed = parseTimeInput(draft);
    setDraft(null);
    if (parsed !== null) {
      onCommit(parsed);
    }
  };

  return (
    <input
      type="text"
      dir="ltr"
      value={draft ?? formatSec(valueSec)}
      onFocus={(e) => {
        setDraft(formatSec(valueSec));
        requestAnimationFrame(() => e.target.select());
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commitValue}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        }
      }}
      title="הקלד או הדבק זמן (למשל 00:22.4 או 22.4) ולחץ Enter"
      className="w-20 text-center font-mono text-xs font-bold text-emerald-300 bg-zinc-950 px-1.5 py-1 rounded-lg border border-zinc-700 focus:border-emerald-400 focus:outline-none"
    />
  );
}

export default function LyricTimelineMatrix({
  audioUrl,
  linesList,
  syncedLines,
  onChangeSyncedLines,
}: LyricTimelineMatrixProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [duration, setDuration] = useState(180);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedClock, setCopiedClock] = useState(false);

  // AI Lyric & Flow Assistant state
  const [showAiHelper, setShowAiHelper] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [assistBpm, setAssistBpm] = useState("100");
  const [assistLang, setAssistLang] = useState<"auto" | "he" | "en">("auto");
  const [assistLoading, setAssistLoading] = useState(false);
  const [assistError, setAssistError] = useState<string | null>(null);
  const [assistResult, setAssistResult] = useState<LyricAssistResult | null>(
    null,
  );

  useEffect(() => {
    if (linesList.length === 0) return;
    if (syncedLines.length === linesList.length) return;

    const usable = Math.max(duration - 4, linesList.length * 2.5);
    const step = usable / linesList.length;
    const initial: MatrixLine[] = linesList.map((text, idx) => {
      const start = Number((2 + idx * step).toFixed(1));
      const end = Number((2 + (idx + 1) * step - 0.2).toFixed(1));
      return { text, time: start, endTime: Math.max(start + 0.8, end) };
    });
    onChangeSyncedLines(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesList.join("|"), duration]);

  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    const tick = () => {
      if (audioRef.current) {
        setCurrentTime(audioRef.current.currentTime);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  if (!audioUrl || linesList.length === 0) {
    return null;
  }

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const jumpRelative = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(duration, el.currentTime + delta));
    el.currentTime = next;
    setCurrentTime(next);
  };

  const handleCopyCurrentClock = async () => {
    const formatted = formatSec(currentTime);
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedClock(true);
      setTimeout(() => setCopiedClock(false), 1500);
    } catch {}
  };

  const auditionLine = (startTime: number) => {
    const el = audioRef.current;
    if (!el) return;
    const preRoll = Math.max(0, startTime - 1.2);
    el.currentTime = preRoll;
    setCurrentTime(preRoll);
    void el.play();
    setIsPlaying(true);
  };

  const updateLineTime = (index: number, newStart: number) => {
    const clampedStart = Math.max(
      0,
      Math.min(duration - 0.5, Number(newStart.toFixed(1))),
    );
    const updated = syncedLines.map((item, idx) => {
      if (idx !== index) return item;
      const oldSpan =
        typeof item.endTime === "number" && item.endTime > item.time
          ? item.endTime - item.time
          : 3.2;
      return {
        ...item,
        time: clampedStart,
        endTime: Number(Math.min(duration, clampedStart + oldSpan).toFixed(1)),
      };
    });
    onChangeSyncedLines(updated);
  };

  const updateLineEnd = (index: number, newEnd: number) => {
    const updated = syncedLines.map((item, idx) => {
      if (idx !== index) return item;
      const safeEnd = Math.max(
        item.time + 0.4,
        Math.min(duration, Number(newEnd.toFixed(1))),
      );
      return { ...item, endTime: safeEnd };
    });
    onChangeSyncedLines(updated);
  };

  const safeActiveIdx = Math.min(
    Math.max(0, activeLineIdx),
    Math.max(0, syncedLines.length - 1),
  );

  const handleRequestLyricAssist = async (overrideIdx?: number) => {
    const idx =
      typeof overrideIdx === "number" ? overrideIdx : safeActiveIdx;
    const targetLine = syncedLines[idx];
    if (!targetLine?.text.trim()) return;

    setActiveLineIdx(idx);
    setShowAiHelper(true);
    setAssistLoading(true);
    setAssistError(null);

    try {
      const prevLines = syncedLines
        .slice(Math.max(0, idx - 3), idx)
        .map((l) => l.text);
      const res = await fetch("/api/lyric-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentLine: targetLine.text,
          previousLines: prevLines,
          bpm: Number(assistBpm) || null,
          language: assistLang,
        }),
      });
      const data = (await res.json()) as LyricAssistResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "שגיאה בקבלת הצעות חרוזים ופלואו.");
      }
      setAssistResult(data);
    } catch (err: unknown) {
      setAssistError(
        err instanceof Error ? err.message : "שגיאה בסיוע כתיבה AI.",
      );
    } finally {
      setAssistLoading(false);
    }
  };

  const handleInsertTextIntoActiveRow = (
    text: string,
    mode: "append" | "replace" | "new_row",
  ) => {
    if (syncedLines.length === 0) return;
    if (mode === "new_row") {
      const base = syncedLines[safeActiveIdx];
      const nextItem = syncedLines[safeActiveIdx + 1];
      const start = Number(
        (typeof base.endTime === "number" ? base.endTime + 0.2 : base.time + 2.8).toFixed(1),
      );
      const end = Number(
        Math.min(
          duration,
          nextItem && nextItem.time > start + 0.6 ? nextItem.time - 0.1 : start + 2.8,
        ).toFixed(1),
      );
      const nextLines = [...syncedLines];
      nextLines.splice(safeActiveIdx + 1, 0, {
        text,
        time: Math.min(duration - 0.5, start),
        endTime: Math.max(start + 0.5, end),
      });
      onChangeSyncedLines(nextLines);
      setActiveLineIdx(safeActiveIdx + 1);
      return;
    }

    const updated = syncedLines.map((item, idx) => {
      if (idx !== safeActiveIdx) return item;
      return {
        ...item,
        text: mode === "append" ? `${item.text.trim()} ${text}`.trim() : text,
      };
    });
    onChangeSyncedLines(updated);
  };

  return (
    <div className="rounded-2xl border border-emerald-500/40 bg-zinc-950/90 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
          <span className="text-xs sm:text-sm font-black text-white">
            מטריצת סרגל זמן — הקלד או הדבק זמן מדויק לכל שורה
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAiHelper((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
              showAiHelper
                ? "border-purple-400 bg-purple-600/30 text-white"
                : "border-purple-500/40 bg-purple-500/15 hover:bg-purple-500/25 text-purple-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Lyric &amp; Flow</span>
            {showAiHelper ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <span
            dir="ltr"
            className="font-mono text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/30"
          >
            {formatSec(currentTime)} / {formatSec(duration)}
          </span>
          <button
            type="button"
            onClick={() => void handleCopyCurrentClock()}
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
          >
            {copiedClock ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span>{copiedClock ? "הועתק!" : "העתק זמן שעון"}</span>
          </button>
        </div>
      </div>

      {/* Inline AI Lyric & Flow Helper Drawer */}
      {showAiHelper && syncedLines.length > 0 && (
        <div className="rounded-2xl border border-purple-500/40 bg-gradient-to-b from-purple-950/35 to-zinc-950 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-300" />
              <span className="text-xs font-extrabold text-white">
                עוזר כתיבה, חרוזים ופלואו AI (עברית / English)
              </span>
            </div>
            <span className="rounded-full border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 text-[10px] font-bold text-purple-200">
              שורה פעילה #{safeActiveIdx + 1} ·{" "}
              {estimateSyllables(syncedLines[safeActiveIdx]?.text || "")} הברות
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <select
              value={safeActiveIdx}
              onChange={(e) => setActiveLineIdx(Number(e.target.value))}
              className="sm:col-span-6 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-purple-400 focus:outline-none"
            >
              {syncedLines.map((line, i) => (
                <option key={`opt-${i}`} value={i}>
                  {i + 1}. {line.text.slice(0, 46)}
                  {line.text.length > 46 ? "…" : ""}
                </option>
              ))}
            </select>

            <input
              dir="ltr"
              type="number"
              min={40}
              max={220}
              value={assistBpm}
              onChange={(e) => setAssistBpm(e.target.value)}
              placeholder="BPM"
              title="קצב השיר (BPM)"
              className="sm:col-span-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-mono text-white text-center focus:border-purple-400 focus:outline-none"
            />

            <select
              value={assistLang}
              onChange={(e) =>
                setAssistLang(e.target.value as "auto" | "he" | "en")
              }
              className="sm:col-span-2 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-white focus:border-purple-400 focus:outline-none"
            >
              <option value="auto">שפה: אוטומטי</option>
              <option value="he">עברית</option>
              <option value="en">English</option>
            </select>

            <button
              type="button"
              disabled={assistLoading}
              onClick={() => void handleRequestLyricAssist()}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 px-3 py-2 text-xs font-extrabold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {assistLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{assistLoading ? "חושב..." : "הצע"}</span>
            </button>
          </div>

          {assistError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <span>{assistError}</span>
            </div>
          )}

          {assistResult && (
            <div className="space-y-3 pt-1">
              {/* Rhyme chips */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-emerald-300">
                  חרוזים מומלצים (לחץ להוספה לסוף שורה #{safeActiveIdx + 1}):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {assistResult.rhymes.map((r, i) => (
                    <button
                      key={`${r.word}-${i}`}
                      type="button"
                      onClick={() =>
                        handleInsertTextIntoActiveRow(r.word, "append")
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-200 cursor-pointer transition"
                    >
                      <span>{r.word}</span>
                      <span className="rounded bg-zinc-950/70 px-1 text-[10px] font-mono text-zinc-400">
                        {r.syllables}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Next-line completions */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-purple-300">
                  הצעות לשורה הבאה (מותאמות ל-{assistBpm || "100"} BPM):
                </span>
                <div className="space-y-1.5">
                  {assistResult.nextLines.map((nl, i) => (
                    <div
                      key={`${nl.text}-${i}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-white">
                            {nl.text}
                          </span>
                          <span className="rounded-md bg-purple-500/15 border border-purple-500/30 px-1.5 py-0.5 text-[10px] font-mono text-purple-200">
                            {nl.syllables} הברות
                          </span>
                        </div>
                        {nl.flowNote && (
                          <p className="text-[10px] text-zinc-400">
                            {nl.flowNote}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleInsertTextIntoActiveRow(nl.text, "replace")
                          }
                          className="rounded-lg border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1 text-[10px] font-bold text-zinc-100 cursor-pointer"
                        >
                          החלף בשורה
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleInsertTextIntoActiveRow(nl.text, "new_row")
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-purple-600 hover:bg-purple-500 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>הוסף שורה</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {assistResult.tipHe && (
                <p className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
                  <strong>טיפ פלואו: </strong>
                  {assistResult.tipHe}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 space-y-2.5">
        <audio
          ref={audioRef}
          src={audioUrl}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (d && !Number.isNaN(d)) setDuration(d);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3.5 py-1.5 text-xs font-black text-zinc-950 cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>{isPlaying ? "השהה" : "נגן שיר"}</span>
          </button>

          <button
            type="button"
            onClick={() => jumpRelative(-3)}
            className="inline-flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 text-xs font-bold text-zinc-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>חזור 3 שנ׳</span>
          </button>

          <span className="text-[11px] text-zinc-400 mr-auto">
            טיפ: עצור את השיר, העתק/הקלד את השעה בתיבת הכניסה או לחץ על
            &quot;כאן&quot; 📍
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={duration}
          step={0.1}
          value={currentTime}
          onChange={(e) => {
            const val = Number(e.target.value);
            setCurrentTime(val);
            if (audioRef.current) audioRef.current.currentTime = val;
          }}
          className="w-full accent-emerald-400 cursor-pointer"
        />
      </div>

      <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
        {syncedLines.map((line, idx) => {
          const isCurrent =
            currentTime >= line.time &&
            (typeof line.endTime !== "number" || currentTime <= line.endTime);

          return (
            <div
              key={`${idx}-${line.text}`}
              className={`rounded-xl border p-3 transition space-y-2 ${
                isCurrent
                  ? "border-emerald-400 bg-emerald-500/15"
                  : "border-zinc-800 bg-zinc-900/60"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-zinc-500 w-5">
                    {idx + 1}.
                  </span>
                  <button
                    type="button"
                    title="האזן לשורה זו"
                    onClick={() => auditionLine(line.time)}
                    className="p-1.5 rounded-lg bg-zinc-800 hover:bg-emerald-500 hover:text-zinc-950 text-emerald-400 transition cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs sm:text-sm font-bold text-white">
                    {line.text}
                  </span>
                  <span
                    title="מספר הברות משוער בשורה"
                    className="rounded-md border border-zinc-700/80 bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-400 whitespace-nowrap"
                  >
                    {estimateSyllables(line.text)} הברות
                  </span>
                  <button
                    type="button"
                    title="פתח הצעות חרוזים ופלואו AI לשורה זו"
                    onClick={() => void handleRequestLyricAssist(idx)}
                    className="p-1 rounded-lg border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/25 text-purple-300 transition cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-zinc-400 font-bold">כניסה:</span>
                  <TimeEditBox
                    valueSec={line.time}
                    onCommit={(newSec) => updateLineTime(idx, newSec)}
                  />
                  <button
                    type="button"
                    title="הצמד כניסה למיקום הנגן הנוכחי"
                    onClick={() => updateLineTime(idx, currentTime)}
                    className="inline-flex items-center gap-1 rounded-lg bg-purple-600/80 hover:bg-purple-500 px-2 py-1 font-bold text-white cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>כאן</span>
                  </button>

                  <span className="text-zinc-400 font-bold mr-1">היעלמות:</span>
                  <TimeEditBox
                    valueSec={line.endTime ?? line.time + 3}
                    onCommit={(newSec) => updateLineEnd(idx, newSec)}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <span className="text-[10px] text-zinc-500 whitespace-nowrap">
                  סרגל מהיר:
                </span>
                <input
                  type="range"
                  min={0}
                  max={duration}
                  step={0.1}
                  value={line.time}
                  onChange={(e) => updateLineTime(idx, Number(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
