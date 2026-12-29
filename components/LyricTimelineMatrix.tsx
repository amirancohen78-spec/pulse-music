"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  MapPin,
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

function formatSec(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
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

  return (
    <div className="rounded-2xl border border-emerald-500/40 bg-zinc-950/90 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
          <span className="text-xs sm:text-sm font-black text-white">
            מטריצת סרגל זמן — תזמון מדויק לכל שורה
          </span>
        </div>
        <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/30">
          {formatSec(currentTime)} / {formatSec(duration)}
        </span>
      </div>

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
            טיפ: לחץ על 🔊 ליד שורה כדי לשמוע רק אותה ולדייק את הסרגל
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
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => updateLineTime(idx, line.time - 0.2)}
                    className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-2 py-1 font-bold text-zinc-200 cursor-pointer"
                  >
                    -0.2s
                  </button>
                  <span className="font-mono font-bold text-emerald-300 bg-zinc-950 px-2 py-1 rounded-lg border border-zinc-800">
                    כניסה: {formatSec(line.time)}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateLineTime(idx, line.time + 0.2)}
                    className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-2 py-1 font-bold text-zinc-200 cursor-pointer"
                  >
                    +0.2s
                  </button>
                  <button
                    type="button"
                    title="הצמד כניסה למיקום הנגן הנוכחי"
                    onClick={() => updateLineTime(idx, currentTime)}
                    className="inline-flex items-center gap-1 rounded-lg bg-purple-600/80 hover:bg-purple-500 px-2 py-1 font-bold text-white cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>כאן</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 pt-1">
                <div className="sm:col-span-9 flex items-center gap-2">
                  <span className="text-[10px] text-zinc-400 whitespace-nowrap">
                    מיקום בשיר:
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={duration}
                    step={0.1}
                    value={line.time}
                    onChange={(e) =>
                      updateLineTime(idx, Number(e.target.value))
                    }
                    className="w-full accent-purple-500 cursor-pointer"
                  />
                </div>

                <div className="sm:col-span-3 flex items-center justify-end gap-1 text-[10px] text-zinc-400">
                  <span>היעלמות:</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateLineEnd(idx, (line.endTime ?? line.time + 3) - 0.3)
                    }
                    className="rounded bg-zinc-800 hover:bg-zinc-700 px-1.5 py-0.5 text-zinc-200 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono text-zinc-200">
                    {formatSec(line.endTime ?? line.time + 3)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateLineEnd(idx, (line.endTime ?? line.time + 3) + 0.3)
                    }
                    className="rounded bg-zinc-800 hover:bg-zinc-700 px-1.5 py-0.5 text-zinc-200 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
