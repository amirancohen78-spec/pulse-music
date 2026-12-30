"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Disc3,
  Download,
  Guitar,
  Loader2,
  Mic,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import { ProStudioGate } from "@/components/ProStudioGate";
import {
  parseChordMidi,
  renderSketchToWavBlob,
  scheduleStepOnContext,
  type SketchInstrument,
} from "@/lib/sketchAudioEngine";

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

const INSTRUMENTS: Array<{ id: SketchInstrument; label: string }> = [
  { id: "piano", label: "פסנתר חם" },
  { id: "synth", label: "סינת' פופ" },
  { id: "pad", label: "פאד אמביינט" },
];
export default function LyricSketchStudioPage() {
  const [lyrics, setLyrics] = useState("");
  const [genre, setGenre] = useState(GENRES[0]);
  const [mood, setMood] = useState(MOODS[0]);
  const [loading, setLoading] = useState(false);
  const [exportingWav, setExportingWav] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sketch, setSketch] = useState<LyricSketchResult | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [instrument, setInstrument] = useState<SketchInstrument>("piano");
  const [transpose, setTranspose] = useState<number>(0);

  const [isRecording, setIsRecording] = useState(false);
  const [vocalBlobUrl, setVocalBlobUrl] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  function stopPlayback() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setActiveStep(0);
  }

  function stopVocalRecording() {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }

  useEffect(() => {
    return () => {
      stopPlayback();
      stopVocalRecording();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  function startPlaybackLoop() {
    if (!sketch) return;
    stopPlayback();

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
        : Array.of("Am", "F", "C", "G");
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
      scheduleStepOnContext(
        ctx,
        ctx.currentTime,
        chordMidi,
        melodyMidi,
        stepSec,
        current % 2 === 0,
        instrument,
        transpose,
      );
      setActiveStep(current);
      current = (current + 1) % totalSteps;
    };

    tick();
    timerRef.current = window.setInterval(tick, stepMs);
  }

  function togglePlaySketch() {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlaybackLoop();
    }
  }

  async function toggleVocalRecording() {
    if (isRecording) {
      stopVocalRecording();
      stopPlayback();
      return;
    }

    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: "audio/webm",
        });
        const url = URL.createObjectURL(blob);
        setVocalBlobUrl(url);
        stream.getTracks().forEach((t) => t.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      if (!isPlaying) {
        startPlaybackLoop();
      }
    } catch {
      setError("לא ניתן לגשת למיקרופון. ודא שאישרת גישה למיקרופון בדפדפן.");
    }
  }

  async function handleExportWav() {
    if (!sketch) return;
    setExportingWav(true);
    try {
      const chords =
        sketch.chordProgression?.length > 0
          ? sketch.chordProgression
          : Array.of("Am", "F", "C", "G");
      const melody =
        sketch.melodyMidiNotes?.length > 0
          ? sketch.melodyMidiNotes
          : Array.of(60, 64, 67, 65, 64, 62, 60, 59);

      const wavBlob = await renderSketchToWavBlob({
        chords,
        melody,
        bpm: sketch.bpm || 96,
        instrument,
        transpose,
        loops: 2,
      });

      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sketch.suggestedTitle || "pulse-sketch"}-demo.wav`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportingWav(false);
    }
  }

  async function handleGenerateSketch() {
    stopPlayback();
    stopVocalRecording();
    setVocalBlobUrl(null);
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

      setTranspose(0);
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
            הדבק מילות שיר, קבל מהלך אקורדים, מנגינת פזמון, הקלט שירה וייצא קובץ
            WAV
          </p>
        </div>
      </div>

      <ProStudioGate
        featureName="מלחין ומפיק סקיצות AI לכותבים"
        featureDescription="הפיכת מילים לסקיצה מוזיקלית חיה, שינוי סולם, הקלטת שירה וייצוא קובץ WAV זמינים למנויי PULSE PRO."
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
                  מנגינה חיה, הקלטת שירה וייצוא קובץ WAV.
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

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={togglePlaySketch}
                        className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-black transition ${
                          isPlaying
                            ? "bg-rose-500 text-white shadow-lg shadow-rose-500/25"
                            : "bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400"
                        }`}
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="h-4 w-4" />
                            <span>עצור</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4" />
                            <span>נגן ליווי</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void toggleVocalRecording()}
                        className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-black transition ${
                          isRecording
                            ? "animate-pulse border-rose-400 bg-rose-600 text-white"
                            : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-rose-500/50 hover:text-white"
                        }`}
                      >
                        {isRecording ? (
                          <>
                            <Square className="h-3.5 w-3.5" />
                            <span>סיים הקלטה</span>
                          </>
                        ) : (
                          <>
                            <Mic className="h-3.5 w-3.5 text-rose-400" />
                            <span>הקלט שירה</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3">
                    <div className="flex items-center gap-1.5">
                      {INSTRUMENTS.map((inst) => (
                        <button
                          key={inst.id}
                          type="button"
                          onClick={() => {
                            setInstrument(inst.id);
                            if (isPlaying) stopPlayback();
                          }}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                            instrument === inst.id
                              ? "bg-purple-600 text-white"
                              : "bg-zinc-900 text-zinc-400 hover:text-white"
                          }`}
                        >
                          {inst.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-zinc-400">
                        סולם (Transpose):
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTranspose((t) => Math.max(-6, t - 1));
                          if (isPlaying) stopPlayback();
                        }}
                        className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-200 hover:text-white"
                        aria-label="הנמך חצי טון"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span
                        dir="ltr"
                        className="min-w-[36px] text-center text-xs font-black text-emerald-400"
                      >
                        {transpose > 0 ? `+${transpose}` : transpose}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTranspose((t) => Math.min(6, t + 1));
                          if (isPlaying) stopPlayback();
                        }}
                        className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-200 hover:text-white"
                        aria-label="הגבה חצי טון"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {vocalBlobUrl && (
                    <div className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-950/20 p-3.5">
                      <p className="mb-2 text-xs font-bold text-rose-300">
                        הקלטת הסקיצה הקולית שלך מוכנה להשמעה:
                      </p>
                      <audio
                        controls
                        src={vocalBlobUrl}
                        className="h-9 w-full"
                      />
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3 text-center">
                      <p className="text-[11px] text-zinc-400">סולם מקור</p>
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

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={exportingWav}
                      onClick={() => void handleExportWav()}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-xs font-black text-zinc-950 transition hover:bg-white disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" />
                      <span>
                        {exportingWav
                          ? "מייצא קובץ WAV..."
                          : "הורד פלייבק סקיצה (WAV)"}
                      </span>
                    </button>

                    <Link
                      href={`/gigs?title=${encodeURIComponent(
                        `דרוש מפיק / נגן לשיר "${sketch.suggestedTitle}" (${sketch.key}, ${sketch.bpm} BPM)`,
                      )}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-black text-emerald-300 transition hover:bg-emerald-500/25"
                    >
                      <Guitar className="h-4 w-4" />
                      <span>פרסם בלוח הנגנים לגיוס מפיק</span>
                    </Link>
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
