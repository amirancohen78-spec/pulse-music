"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Guitar,
  Layers,
  Music,
  Pin,
  Sparkles,
  Trash2,
} from "lucide-react";
import { TrackAudioTags } from "@/lib/types";
import {
  deleteTrackTags,
  verifyAndPinTrackTags,
} from "@/app/actions/track-tags";

interface TrackTagsCardProps {
  track: TrackAudioTags;
  canEdit?: boolean;
  artistSlug?: string;
  onVerified?: () => void;
}

export function TrackTagsCard({
  track,
  canEdit = false,
  artistSlug,
  onVerified,
}: TrackTagsCardProps) {
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(track.is_verified);
  const [showSections, setShowSections] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleVerify() {
    setVerifying(true);
    try {
      await verifyAndPinTrackTags(
        track.id,
        {
          bpm: track.bpm,
          musicalKey: track.musical_key,
          timeSignature: track.time_signature,
          leadInstruments: track.lead_instruments,
          secondaryInstruments: track.secondary_instruments,
          chordProgression: track.chord_progression,
          sections: track.sections,
        },
        artistSlug,
      );
      setVerified(true);
      onVerified?.();
    } catch (err) {
      alert(err instanceof Error ? err.message : "שגיאה באימות התגיות");
    } finally {
      setVerifying(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`למחוק את השיר "${track.title}" מקטלוג האקורדים?`)) {
      return;
    }
    setDeleting(true);
    try {
      await deleteTrackTags(track.id, artistSlug);
      onVerified?.();
    } catch (err) {
      alert(err instanceof Error ? err.message : "שגיאה במחיקת השיר");
      setDeleting(false);
    }
  }

  return (
    <article
      dir="rtl"
      className="rounded-2xl border border-zinc-800/90 bg-zinc-950/75 p-4 sm:p-5 shadow-lg space-y-4 transition hover:border-zinc-700"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800/80 pb-3.5">
        <div>
          <h3 className="text-lg sm:text-xl font-black text-white">
            {track.title}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            {track.bpm && (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 border border-zinc-800 px-2.5 py-0.5 font-bold text-emerald-400">
                <Clock className="h-3 w-3" />
                <span>{track.bpm} BPM</span>
              </span>
            )}
            {track.musical_key && (
              <span
                dir="ltr"
                className="inline-flex items-center gap-1 rounded-full bg-zinc-900 border border-zinc-800 px-2.5 py-0.5 font-bold text-purple-300"
              >
                <Music className="h-3 w-3" />
                <span>Key: {track.musical_key}</span>
              </span>
            )}
            <span
              dir="ltr"
              className="rounded-full bg-zinc-900 border border-zinc-800 px-2.5 py-0.5 font-semibold text-zinc-400"
            >
              {track.time_signature || "4/4"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {verified ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>מאומת ונעוץ</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>תיוג AI אוטומטי</span>
            </span>
          )}

          {canEdit && !verified && (
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleVerify()}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-500 hover:bg-emerald-400 px-3 py-1 text-xs font-black text-zinc-950 transition cursor-pointer disabled:opacity-50"
            >
              <Pin className="h-3 w-3" />
              <span>{verifying ? "נועל..." : "אמת ונעץ"}</span>
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleDelete()}
              title="מחק שיר מהקטלוג"
              className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-2.5 py-1 text-xs font-bold text-red-400 transition cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-300">
            <Guitar className="h-3.5 w-3.5 text-emerald-400" />
            <span>כלים מובילים (Lead)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {track.lead_instruments.map((inst) => (
              <span
                key={inst}
                className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-300"
              >
                {inst}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-300">
            <Layers className="h-3.5 w-3.5 text-purple-400" />
            <span>כלי ליווי ושכבות (Secondary)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {track.secondary_instruments.map((inst) => (
              <span
                key={inst}
                className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-xs font-medium text-zinc-300"
              >
                {inst}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {track.chord_progression.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" dir="ltr">
            {track.chord_progression.map((chord) => (
              <span
                key={chord}
                className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 font-mono text-xs font-black text-purple-200"
              >
                {chord}
              </span>
            ))}
          </div>
        )}

        {track.sections.length > 0 && (
          <button
            type="button"
            onClick={() => setShowSections((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-3.5 py-1.5 text-xs font-bold text-zinc-200 transition cursor-pointer"
          >
            <span>
              {showSections
                ? "הסתר פירוט מקטעים"
                : `פירוט מקטעים ואקורדים (${track.sections.length})`}
            </span>
            {showSections ? (
              <ChevronUp className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-emerald-400" />
            )}
          </button>
        )}
      </div>

      {showSections && track.sections.length > 0 && (
        <div className="space-y-2.5 border-t border-zinc-800/80 pt-4">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {track.sections.map((section, idx) => (
              <div
                key={`${section.name}-${idx}`}
                className="rounded-xl border border-zinc-800/80 bg-zinc-900/70 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white">
                    {section.name}
                  </span>
                  <span
                    dir="ltr"
                    className="rounded-md bg-purple-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-purple-300"
                  >
                    {section.chords.join(" · ")}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-zinc-400">
                  <strong className="text-zinc-300">מוביל:</strong>{" "}
                  {section.leadInstruments.join(", ")}
                  {section.secondaryInstruments.length > 0 && (
                    <>
                      {" · "}
                      <strong className="text-zinc-300">רקע:</strong>{" "}
                      {section.secondaryInstruments.join(", ")}
                    </>
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
