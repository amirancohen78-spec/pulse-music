"use client";

import { Filter, X } from "lucide-react";

interface ArtistTrackFiltersProps {
  availableInstruments: string[];
  availableChords: string[];
  selectedInstrument: string;
  selectedChord: string;
  onSelectInstrument: (inst: string) => void;
  onSelectChord: (chord: string) => void;
}

export function ArtistTrackFilters({
  availableInstruments,
  availableChords,
  selectedInstrument,
  selectedChord,
  onSelectInstrument,
  onSelectChord,
}: ArtistTrackFiltersProps) {
  const hasFilters = Boolean(selectedInstrument || selectedChord);

  if (availableInstruments.length === 0 && availableChords.length === 0) {
    return null;
  }

  return (
    <div
      dir="rtl"
      className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-3.5"
    >
      <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-400">
        <Filter className="h-3.5 w-3.5 text-emerald-400" />
        <span>סינון רפרטואר:</span>
      </div>

      {availableInstruments.length > 0 && (
        <select
          value={selectedInstrument}
          onChange={(e) => onSelectInstrument(e.target.value)}
          className="rounded-full border border-zinc-700 bg-zinc-950 px-3.5 py-1.5 text-xs font-bold text-zinc-200 focus:border-emerald-500 focus:outline-none cursor-pointer"
        >
          <option value="">כל כלי הנגינה</option>
          {availableInstruments.map((inst) => (
            <option key={inst} value={inst}>
              {inst}
            </option>
          ))}
        </select>
      )}

      {availableChords.length > 0 && (
        <select
          dir="ltr"
          value={selectedChord}
          onChange={(e) => onSelectChord(e.target.value)}
          className="rounded-full border border-zinc-700 bg-zinc-950 px-3.5 py-1.5 font-mono text-xs font-bold text-purple-200 focus:border-purple-500 focus:outline-none cursor-pointer"
        >
          <option value="">All Chords</option>
          {availableChords.map((chord) => (
            <option key={chord} value={chord}>
              {chord}
            </option>
          ))}
        </select>
      )}

      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            onSelectInstrument("");
            onSelectChord("");
          }}
          className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-500/30 px-3 py-1 text-xs font-bold text-rose-300 hover:bg-rose-500/25 transition cursor-pointer"
        >
          <X className="h-3 w-3" />
          <span>נקה סינון</span>
        </button>
      )}
    </div>
  );
}
