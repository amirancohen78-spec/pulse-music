import { Guitar, Music } from "lucide-react";
import { TrackAudioTags } from "@/lib/types";

export function ArtistTagStats({ tracks }: { tracks: TrackAudioTags[] }) {
  const instrumentCounts = new Map<string, number>();
  const chordCounts = new Map<string, number>();

  for (const track of tracks) {
    const allInstruments = [
      ...track.lead_instruments,
      ...track.secondary_instruments,
    ];
    for (const inst of allInstruments) {
      instrumentCounts.set(inst, (instrumentCounts.get(inst) ?? 0) + 1);
    }
    for (const chord of track.chord_progression) {
      chordCounts.set(chord, (chordCounts.get(chord) ?? 0) + 1);
    }
  }

  const topInstruments = Array.from(instrumentCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topChords = Array.from(chordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (topInstruments.length === 0 && topChords.length === 0) return null;

  return (
    <section
      dir="rtl"
      className="grid gap-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/60 p-5 sm:grid-cols-2"
    >
      <div className="space-y-2.5">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-300">
          <Guitar className="h-3.5 w-3.5 text-emerald-400" />
          <span>הכלים הבולטים ברפרטואר</span>
        </h4>
        <div className="flex flex-wrap gap-2">
          {topInstruments.map(([name, count]) => (
            <span
              key={name}
              className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300"
            >
              {name} ({count})
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-300">
          <Music className="h-3.5 w-3.5 text-purple-400" />
          <span>האקורדים המרכזיים</span>
        </h4>
        <div className="flex flex-wrap gap-2" dir="ltr">
          {topChords.map(([chord, count]) => (
            <span
              key={chord}
              className="rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 font-mono text-xs font-black text-purple-200"
            >
              {chord} ({count})
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
