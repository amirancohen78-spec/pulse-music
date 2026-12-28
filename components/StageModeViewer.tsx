"use client";

import React, { useEffect, useState } from "react";
import {
  Play,
  Pause,
  Maximize2,
  Minimize2,
  RotateCcw,
  Plus,
  Minus,
} from "lucide-react";

const NOTES_SHARP = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];
const FLAT_TO_SHARP: Record<string, string> = {
  Db: "C#",
  Eb: "D#",
  Gb: "F#",
  Ab: "G#",
  Bb: "A#",
};

function transposeChordText(text: string, semitones: number): string {
  if (semitones === 0) return text;
  return text.replace(
    /\b([A-G][#b]?)(m|maj|min|dim|aug|sus|add)?([0-9]*)(?:\/([A-G][#b]?))?\b/g,
    (_, root, quality = "", ext = "", bass) => {
      const shift = (note: string) => {
        const normalized = FLAT_TO_SHARP[note] || note;
        const idx = NOTES_SHARP.indexOf(normalized);
        if (idx === -1) return note;
        const nextIdx = (idx + semitones + 120) % 12;
        return NOTES_SHARP[nextIdx];
      };
      const newRoot = shift(root);
      const newBass = bass ? `/${shift(bass)}` : "";
      return `${newRoot}${quality}${ext}${newBass}`;
    },
  );
}

interface StageModeViewerProps {
  title: string;
  lyrics?: string | null;
  chords?: string | null;
}

export function StageModeViewer({
  title,
  lyrics,
  chords,
}: StageModeViewerProps) {
  const [tab, setTab] = useState<"lyrics" | "chords">(
    chords ? "chords" : "lyrics",
  );
  const [semitones, setSemitones] = useState(0);
  const [scrolling, setScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState<1 | 2 | 3>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fontSize, setFontSize] = useState<"text-sm" | "text-base" | "text-xl">(
    "text-sm",
  );

  useEffect(() => {
    if (!scrolling) return;
    const interval = setInterval(() => {
      window.scrollBy({ top: scrollSpeed, behavior: "auto" });
    }, 45);
    return () => clearInterval(interval);
  }, [scrolling, scrollSpeed]);

  const displayedChords = chords ? transposeChordText(chords, semitones) : "";

  const controlsBar = (
    <div
      dir="rtl"
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-2.5"
    >
      {/* בחירת מילים / אקורדים */}
      {lyrics && chords && (
        <div className="flex gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setTab("lyrics")}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              tab === "lyrics"
                ? "bg-sky-500 text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            מילים
          </button>
          <button
            type="button"
            onClick={() => setTab("chords")}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              tab === "chords"
                ? "bg-sky-500 text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            אקורדים
          </button>
        </div>
      )}

      {/* כפתורי שינוי טון (רק באקורדים) */}
      {tab === "chords" && chords && (
        <div className="flex items-center gap-1.5 bg-zinc-900 px-2.5 py-1 rounded-xl border border-zinc-800 text-xs">
          <span className="text-zinc-400 font-semibold">טון:</span>
          <button
            type="button"
            onClick={() => setSemitones((s) => s - 1)}
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-white cursor-pointer"
            title="הורד חצי טון"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span
            className="w-7 text-center font-mono font-bold text-emerald-400"
            dir="ltr"
          >
            {semitones > 0 ? `+${semitones}` : semitones}
          </span>
          <button
            type="button"
            onClick={() => setSemitones((s) => s + 1)}
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-white cursor-pointer"
            title="העלה חצי טון"
          >
            <Plus className="w-3 h-3" />
          </button>
          {semitones !== 0 && (
            <button
              type="button"
              onClick={() => setSemitones(0)}
              className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              title="איפוס טון"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* גלילה אוטומטית */}
      <div className="flex items-center gap-1.5 bg-zinc-900 px-2.5 py-1 rounded-xl border border-zinc-800 text-xs">
        <button
          type="button"
          onClick={() => setScrolling(!scrolling)}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer transition ${
            scrolling
              ? "bg-emerald-500 text-zinc-950"
              : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
          }`}
        >
          {scrolling ? (
            <Pause className="w-3 h-3" />
          ) : (
            <Play className="w-3 h-3" />
          )}
          <span>{scrolling ? "עצור גלילה" : "גלילה אוטומטית"}</span>
        </button>
        {scrolling && (
          <button
            type="button"
            onClick={() =>
              setScrollSpeed((s) => (s === 3 ? 1 : ((s + 1) as 1 | 2 | 3)))
            }
            className="px-2 py-1 rounded bg-zinc-800 text-emerald-400 font-bold cursor-pointer"
          >
            x{scrollSpeed}
          </button>
        )}
      </div>

      {/* גודל פונט ומסך מלא לבמה */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            setFontSize((f) =>
              f === "text-sm"
                ? "text-base"
                : f === "text-base"
                  ? "text-xl"
                  : "text-sm",
            )
          }
          className="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
          title="שנה גודל כתב"
        >
          אA+
        </button>
        <button
          type="button"
          onClick={() => {
            setIsFullscreen(!isFullscreen);
            setFontSize(!isFullscreen ? "text-xl" : "text-sm");
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white cursor-pointer transition"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
          <span>{isFullscreen ? "יציאה ממצב במה" : "מצב במה"}</span>
        </button>
      </div>
    </div>
  );

  const contentArea =
    tab === "lyrics" && lyrics ? (
      <pre
        className={`whitespace-pre-wrap font-sans ${fontSize} text-zinc-100 leading-relaxed bg-zinc-950/90 p-5 rounded-2xl border border-zinc-800/80`}
      >
        {lyrics}
      </pre>
    ) : chords ? (
      <pre
        dir="ltr"
        className={`whitespace-pre-wrap font-mono ${fontSize} text-sky-200 leading-relaxed bg-zinc-950/90 p-5 rounded-2xl border border-zinc-800/80 text-left`}
      >
        {displayedChords}
      </pre>
    ) : (
      <pre
        className={`whitespace-pre-wrap font-sans ${fontSize} text-zinc-100 leading-relaxed bg-zinc-950/90 p-5 rounded-2xl border border-zinc-800/80`}
      >
        {lyrics}
      </pre>
    );

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-[99999] bg-black text-white overflow-y-auto p-4 sm:p-8 space-y-4">
        <div className="max-w-4xl mx-auto space-y-4 pb-24">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <h2 className="text-xl font-black text-emerald-400">
              🎸 מצב במה: {title}
            </h2>
          </div>
          {controlsBar}
          {contentArea}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {controlsBar}
      {contentArea}
    </div>
  );
}
