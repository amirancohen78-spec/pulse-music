"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Disc3,
  Loader2,
  Music,
  Pause,
  Play,
  Sparkles,
  Volume2,
} from "lucide-react";
import { ProStudioGate } from "@/components/ProStudioGate";

interface SketchSection {
  sectionName: string;
  lyricsExcerpt: string;
  chords: string;
  deliveryTip: string;
}

interface LyricSketchResult {
  suggestedTitle: string;
  key: string;
  bpm: number;
  timeSignature: string;
  chordProgression: string[];
  melodyMidiNotes: number[];
  arrangementNotes: string;
  sections: SketchSection[];
}

const CHORD_SEMITONES: Record<string, number[]> = {
  C: Array.of(48, 52, 55),
  Cm: Array.of(48, 51, 55),
  D: Array.of(50, 54, 57),
  Dm: Array.of(50, 53, 57),
  E: Array.of(52, 56, 59),
  Em: Array.of(52, 55, 59),
  F: Array.of(53, 57, 60),
  Fm: Array.of(53, 56, 60),
  G: Array.of(55, 59, 62),
  Gm: Array.of(55, 58, 62),
  A: Array.of(57, 61, 64),
  Am: Array.of(57, 60, 64),
  B: Array.of(59, 63, 66),
  Bm: Array.of(59, 62, 66),
};

function parseChordMidi(chordName: string): number[] {
  const clean = chordName.trim().replace(/7|maj|sus|add|9/gi, "");
  return CHORD_SEMITONES[clean] || Array.of(57, 60, 64);
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const GENRES = [
  "פופ ישראלי עכשווי",
  "בלדת פסנתר מרגשת",
  "היפ-הופ / טראפ מלודי",
  "ים-תיכוני מודרני",
  "רוק אלטרנטיבי",
  "R&B / Soul",
];

const MOODS = [
  "מרגש וסוחף",
  "אנרגטי ומרים",
  "נוסטלגי ואינטימי",
  "דרמטי ועוצמתי",
];
export default function LyricSketchStudioPage() {
  const [lyrics, setLyrics] = useState("");
  const [genre, setGenre] = useState(GENRES[0]);
  const [mood, setMood] = useState(MOODS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sketch, setSketch] = useState<LyricSketchResult | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  function stopPlayback() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setActiveStep(0);
  }

  useEffect(() => {
    return () => {
      stopPlayback();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  function playStepSound(
    ctx: AudioContext,
    chordNotes: number[],
    melodyNote: number,
    stepDuration: number,
    isDownbeat: boolean,
  ) {
    const now = ctx.currentTime;

    chordNotes.forEach((midi) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(midiToFreq(midi), now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + stepDuration * 0.95);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + stepDuration);
    });

    const leadOsc = ctx.createOscillator();
    const leadGain = ctx.createGain();
    leadOsc.type = "sine";
    leadOsc.frequency.setValueAtTime(midiToFreq(melodyNote), now);

    leadGain.gain.setValueAtTime(0.001, now);
    leadGain.gain.exponentialRampToValueAtTime(0.09, now + 0.03);
    leadGain.gain.exponentialRampToValueAtTime(
      0.0008,
      now + stepDuration * 0.85,
    );

    leadOsc.connect(leadGain);
    leadGain.connect(ctx.destination);
    leadOsc.start(now);
    leadOsc.stop(now + stepDuration * 0.9);

    if (isDownbeat) {
      const kickOsc = ctx.createOscillator();
      const kickGain = ctx.createGain();
      kickOsc.type = "sine";
      kickOsc.frequency.setValueAtTime(125, now);
      kickOsc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

      kickGain.gain.setValueAtTime(0.18, now);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      kickOsc.connect(kickGain);
      kickGain.connect(ctx.destination);
      kickOsc.start(now);
      kickOsc.stop(now + 0.17);
    }
  }
  function togglePlaySketch() {
    if (!sketch) return;
    if (isPlaying) {
      stopPlayback();
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const chords =
      sketch.chordProgression?.length > 0
        ? sketch.chordProgression
        : ["Am", "F", "C", "G"];
    const melody =
      sketch.melodyMidiNotes?.length > 0
        ? sketch.melodyMidiNotes
        : Array.of(60, 64, 67, 65, 64, 62, 60, 59);

    const bpm = Math.min(150, Math.max(65, sketch.bpm || 96));
    const stepMs = (60 / bpm) * 1000;
    const stepSec = stepMs / 1000;
    const totalSteps = Math.max(8, melody.length);

    let current = 0;
    setIsPlaying(true);
    setActiveStep(0);

    const tick = () => {
      const chordIdx = Math.floor(current / 2) % chords.length;
      const chordMidi = parseChordMidi(chords[chordIdx]);
      const melodyMidi = melody[current % melody.length];
      playStepSound(ctx, chordMidi, melodyMidi, stepSec, current % 2 === 0);
      setActiveStep(current);
      current = (current + 1) % totalSteps;
    };

    tick();
    timerRef.current = window.setInterval(tick, stepMs);
  }

  async function handleGenerateSketch() {
    stopPlayback();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/lyric-sketch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lyrics, genre, mood }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "שגיאה ביצירת הסקיצה");
      }

      setSketch(data.sketch);
    } catch (err) {
      setError(err instanceof Error ? err.message : "אירעה שגיאה בהפקת הסקיצה");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="mx-auto max-w-5xl space-y-6 px-4 py-8 pb-28 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/studio"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 transition hover:text-emerald-400"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>חזרה לסטודיו (4 שירים)</span>
          </Link>
          <h1 className="text-2xl font-black text-white sm:text-3xl">
            מלחין ומפיק סקיצות AI לכותבים 🎹
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            הדבק מילות שיר, קבל מהלך אקורדים, תיק הפקה מלא, ונגן ליווי ומלודיה
            חי לשירה והקלטה
          </p>
        </div>
      </div>

      <ProStudioGate
        featureName="מלחין ומפיק סקיצות AI לכותבים"
        featureDescription="הפיכת מילים לסקיצה מוזיקלית חיה עם מהלך אקורדים, מנגינת פזמון ותיק עיבוד מלא זמינה למנויי PULSE PRO."
      >
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6 lg:col-span-5">
            <div>
              <label className="mb-2 block text-xs font-bold text-zinc-300">
                מילות השיר (בתים / פזמון)
              </label>
              <textarea
                rows={9}
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                placeholder="הדבק כאן את מילות השיר שכתבת..."
                className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5 text-sm leading-relaxed text-white placeholder-zinc-500 focus:border-purple-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-zinc-400">
                  סגנון מוזיקלי
                </label>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white focus:border-emerald-500 focus:outline-none"
                >
                  {GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-zinc-400">
                  אווירה (Mood)
                </label>
                <select
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white focus:border-emerald-500 focus:outline-none"
                >
                  {MOODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={loading || lyrics.trim().length < 10}
              onClick={() => void handleGenerateSketch()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-purple-600 to-emerald-500 px-5 py-3.5 text-sm font-black text-white shadow-lg shadow-purple-500/20 transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>מלחין ומעבד סקיצה עם Gemini AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>הפק סקיצה ולחן למילים</span>
                </>
              )}
            </button>
          </div>
          <div className="space-y-4 lg:col-span-7">
            {!sketch ? (
              <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/30 p-8 text-center">
                <Disc3 className="mb-3 h-10 w-10 text-zinc-600" />
                <p className="text-sm font-bold text-zinc-300">
                  האולפן מוכן למילים שלך
                </p>
                <p className="mt-1 max-w-md text-xs text-zinc-500">
                  הזן מילים משמאל ולחץ על הכפתור כדי לקבל סולם, קצב, אקורדים,
                  מנגינה חיה להשמעה וטיפים לשירה והפקה.
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-3xl border border-purple-500/30 bg-gradient-to-b from-zinc-900 to-zinc-950 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                        <Music className="h-3.5 w-3.5" />
                        <span>סקיצה מוזיקלית מוכנה להשמעה</span>
                      </span>
                      <h2 className="mt-1 text-xl font-black text-white">
                        {sketch.suggestedTitle}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={togglePlaySketch}
                      className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-black transition ${
                        isPlaying
                          ? "bg-rose-500 text-white shadow-lg shadow-rose-500/25"
                          : "bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400"
                      }`}
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4" />
                          <span>עצור ליווי</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          <span>נגן ליווי ומלודיה חי</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3 text-center">
                      <p className="text-[11px] text-zinc-400">סולם (Key)</p>
                      <p
                        className="mt-0.5 text-sm font-black text-purple-300"
                        dir="ltr"
                      >
                        {sketch.key}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3 text-center">
                      <p className="text-[11px] text-zinc-400">קצב (BPM)</p>
                      <p className="mt-0.5 text-sm font-black text-emerald-400">
                        {sketch.bpm}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3 text-center">
                      <p className="text-[11px] text-zinc-400">משקל</p>
                      <p
                        className="mt-0.5 text-sm font-black text-white"
                        dir="ltr"
                      >
                        {sketch.timeSignature}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-zinc-300">
                      <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>מהלך אקורדים ראשי (לופ):</span>
                    </p>
                    <div className="grid grid-cols-4 gap-2" dir="ltr">
                      {sketch.chordProgression.map((chord, idx) => {
                        const isCurrentChord =
                          isPlaying && Math.floor(activeStep / 2) % 4 === idx;
                        return (
                          <div
                            key={`${chord}-${idx}`}
                            className={`rounded-xl border py-2.5 text-center text-sm font-black transition ${
                              isCurrentChord
                                ? "scale-105 border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-md shadow-emerald-500/20"
                                : "border-zinc-800 bg-zinc-950 text-zinc-200"
                            }`}
                          >
                            {chord}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-3.5 text-xs leading-relaxed text-zinc-300">
                    <span className="font-bold text-purple-300">
                      הנחיית הפקה:{" "}
                    </span>
                    {sketch.arrangementNotes}
                  </div>
                </div>

                <div className="space-y-3">
                  {sketch.sections.map((sec, idx) => (
                    <div
                      key={`${sec.sectionName}-${idx}`}
                      className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-emerald-400">
                          {sec.sectionName}
                        </span>
                        <span
                          className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 text-xs font-bold text-purple-300"
                          dir="ltr"
                        >
                          {sec.chords}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm text-white">
                        {sec.lyricsExcerpt}
                      </p>
                      <p className="mt-2 text-xs text-zinc-400">
                        💡 {sec.deliveryTip}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </ProStudioGate>
    </main>
  );
}
