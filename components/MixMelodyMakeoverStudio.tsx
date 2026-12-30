"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Upload,
  Music2,
  Sliders,
  Play,
  Pause,
  RotateCcw,
  Repeat,
  Download,
  Loader2,
  X,
  ChevronDown,
  ChevronUp,
  AudioLines,
  Wand2,
  CheckCircle2,
  AlertCircle,
  Disc3,
  Layers,
  Image as ImageIcon,
  Target,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  FLAT_DSP_PROFILE,
  MAKEOVER_PRESETS,
  getMakeoverPreset,
  scaleDspProfile,
  type MakeoverDspProfile,
} from "@/lib/makeoverPresets";
import { useMixMelodyMakeover } from "@/hooks/useMixMelodyMakeover";
import { FeatureHelpButton } from "./SmartFeatureAssistant";
import ReferenceTrackMatcher, {
  type ReferenceMatchResult,
} from "./ReferenceTrackMatcher";

interface LibraryTrack {
  id: string;
  title: string;
  audio_url: string;
}

interface MixMelodyMakeoverStudioProps {
  artistId?: string | null;
  artistName?: string;
}

const WAVEFORM_BAR_COUNT = 60;

// Deterministic fallback waveform when a remote track cannot be decoded client-side
const FALLBACK_WAVEFORM: number[] = Array.from(
  { length: WAVEFORM_BAR_COUNT },
  (_, i) => {
    const wave =
      Math.abs(Math.sin(i * 0.31)) * 45 +
      Math.abs(Math.cos(i * 0.13 + 0.8)) * 30 +
      ((i * 17) % 15);
    return Math.max(18, Math.min(98, Math.round(wave)));
  },
);

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00.0";
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  const tenths = Math.floor((sec % 1) * 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

function formatBytes(bytes?: number): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extractPeaksFromBuffer(
  buffer: AudioBuffer,
  barCount: number,
): number[] {
  const channel = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(channel.length / barCount));
  const raw: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < barCount; i++) {
    const start = i * blockSize;
    const end = Math.min(channel.length, start + blockSize);
    let peak = 0;
    const step = Math.max(1, Math.floor((end - start) / 256));
    for (let j = start; j < end; j += step) {
      const val = Math.abs(channel[j]);
      if (val > peak) peak = val;
    }
    raw.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  return raw.map((p) => Math.max(16, Math.round((p / maxPeak) * 100)));
}

interface AudioDspNodes {
  ctx: AudioContext;
  low: BiquadFilterNode;
  mid: BiquadFilterNode;
  high: BiquadFilterNode;
  lowpass: BiquadFilterNode;
  compressor: DynamicsCompressorNode;
  gain: GainNode;
}

export default function MixMelodyMakeoverStudio({
  artistId,
  artistName,
}: MixMelodyMakeoverStudioProps) {
  const {
    sourceTrack,
    stems,
    presetId,
    mixBalance,
    melodyVariation,
    notes,
    status,
    statusMessage,
    result,
    error,
    isExporting,
    bitDepth,
    setBitDepth,
    setMixBalance,
    setMelodyVariation,
    setNotes,
    selectFile,
    selectLibraryTrack,
    selectStem,
    applyPreset,
    runMakeover,
    exportWav,
    reset,
  } = useMixMelodyMakeover();

  const [sourceTab, setSourceTab] = useState<"upload" | "library">("upload");
  const [libraryTracks, setLibraryTracks] = useState<LibraryTrack[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [showStems, setShowStems] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [controlTab, setControlTab] = useState<"makeover" | "reference">(
    "makeover",
  );
  const [referenceMatch, setReferenceMatch] =
    useState<ReferenceMatchResult | null>(null);
  const [useReferenceDsp, setUseReferenceDsp] = useState(false);

  // Player state
  const [abMode, setAbMode] = useState<"original" | "makeover">("original");
  const [useAiDsp, setUseAiDsp] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [waveform, setWaveform] = useState<number[]>(FALLBACK_WAVEFORM);
  const [dspUnavailable, setDspUnavailable] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const processedAudioRef = useRef<HTMLAudioElement | null>(null);
  const dspRef = useRef<AudioDspNodes | null>(null);
  const connectedAudioElRef = useRef<HTMLAudioElement | null>(null);
  const decodedBufferRef = useRef<AudioBuffer | null>(null);

  const activePreset = useMemo(() => getMakeoverPreset(presetId), [presetId]);
  const hasAiDsp = Boolean(result?.dspSource === "ai" && result?.dspProfile);
  const scaledDsp = useMemo(() => {
    if (useReferenceDsp && referenceMatch?.dspProfile) {
      return referenceMatch.dspProfile;
    }
    if (useAiDsp && hasAiDsp && result) {
      return result.dspProfile;
    }
    return scaleDspProfile(activePreset.dsp, mixBalance);
  }, [
    useReferenceDsp,
    referenceMatch,
    useAiDsp,
    hasAiDsp,
    result,
    activePreset,
    mixBalance,
  ]);

  const visualizerHref = useMemo(() => {
    const params = new URLSearchParams();
    if (sourceTrack?.title) params.set("title", sourceTrack.title);
    if (artistName) params.set("artist", artistName);
    if (result?.analysis?.detectedBpm) {
      params.set("bpm", String(result.analysis.detectedBpm));
    }
    if (result?.analysis?.detectedKey) {
      params.set("key", result.analysis.detectedKey);
    }
    const qs = params.toString();
    return qs ? `/studio/visualizer?${qs}` : "/studio/visualizer";
  }, [sourceTrack, artistName, result]);
  const hasProcessedFile = Boolean(result?.processedAudioUrl);
  const isBusy =
    status === "uploading" || status === "analyzing" || status === "rendering";

  // Load artist's existing tracks from Supabase when artistId is available
  useEffect(() => {
    if (!artistId) return;
    let active = true;
    const loadLibrary = async () => {
      setLoadingLibrary(true);
      const { data } = await supabase
        .from("artist_tracks")
        .select("id, title, audio_url")
        .eq("artist_id", artistId)
        .order("created_at", { ascending: false });
      if (!active) return;
      setLibraryTracks((data as LibraryTrack[]) || []);
      setLoadingLibrary(false);
    };
    void loadLibrary();
    return () => {
      active = false;
    };
  }, [artistId]);

  const resetPlayerState = useCallback(() => {
    decodedBufferRef.current = null;
    setWaveform(FALLBACK_WAVEFORM);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setAbMode("original");
    setUseAiDsp(false);
    setUseReferenceDsp(false);
    setReferenceMatch(null);
    setDspUnavailable(false);
  }, []);

  const handleApplyPreset = useCallback(
    (nextId: typeof presetId) => {
      setUseAiDsp(false);
      setUseReferenceDsp(false);
      applyPreset(nextId);
    },
    [applyPreset],
  );

  const handleMixBalanceChange = useCallback(
    (value: number) => {
      setUseAiDsp(false);
      setUseReferenceDsp(false);
      setMixBalance(value);
    },
    [setMixBalance],
  );

  const handleApplyMatchedDsp = useCallback((match: ReferenceMatchResult) => {
    setReferenceMatch(match);
    setUseReferenceDsp(true);
    setUseAiDsp(false);
    setAbMode("makeover");
  }, []);

  const handleSelectFile = useCallback(
    (file: File | null) => {
      resetPlayerState();
      selectFile(file);
    },
    [resetPlayerState, selectFile],
  );

  const handleSelectLibraryTrack = useCallback(
    (track: LibraryTrack | null) => {
      resetPlayerState();
      selectLibraryTrack(track);
    },
    [resetPlayerState, selectLibraryTrack],
  );

  const handleReset = useCallback(() => {
    resetPlayerState();
    reset();
  }, [reset, resetPlayerState]);

  const handleRunMakeover = useCallback(async () => {
    const ok = await runMakeover();
    if (ok) {
      setUseReferenceDsp(false);
      setUseAiDsp(true);
      setAbMode("makeover");
    }
  }, [runMakeover]);

  // Decode waveform peaks asynchronously for local uploaded files
  useEffect(() => {
    if (!sourceTrack || sourceTrack.kind !== "upload" || !sourceTrack.file) {
      return;
    }

    let cancelled = false;
    const decodePeaks = async () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const decodeCtx = new AudioCtx();
        const arrayBuffer = await sourceTrack.file!.arrayBuffer();
        const audioBuffer = await decodeCtx.decodeAudioData(arrayBuffer);
        if (!cancelled) {
          decodedBufferRef.current = audioBuffer;
          setWaveform(extractPeaksFromBuffer(audioBuffer, WAVEFORM_BAR_COUNT));
          setDuration(audioBuffer.duration);
        }
        void decodeCtx.close().catch(() => {});
      } catch {
        if (!cancelled) {
          setWaveform(FALLBACK_WAVEFORM);
        }
      }
    };
    void decodePeaks();
    return () => {
      cancelled = true;
    };
  }, [sourceTrack]);

  // Smooth playhead animation using requestAnimationFrame (matches LyricTimelineMatrix pattern)
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    const tick = () => {
      const el =
        hasProcessedFile && abMode === "makeover"
          ? processedAudioRef.current
          : audioRef.current;
      if (el) {
        setCurrentTime(el.currentTime);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, hasProcessedFile, abMode]);

  // Close AudioContext on unmount
  useEffect(() => {
    return () => {
      if (dspRef.current) {
        void dspRef.current.ctx.close().catch(() => {});
        dspRef.current = null;
        connectedAudioElRef.current = null;
      }
    };
  }, []);

  const applyDspProfile = useCallback((profile: MakeoverDspProfile) => {
    const nodes = dspRef.current;
    if (!nodes) return;
    const t = nodes.ctx.currentTime;
    const ramp = 0.04;
    nodes.low.frequency.setTargetAtTime(profile.lowFreqHz, t, ramp);
    nodes.low.gain.setTargetAtTime(profile.lowGainDb, t, ramp);
    nodes.mid.frequency.setTargetAtTime(profile.midFreqHz, t, ramp);
    nodes.mid.Q.setTargetAtTime(profile.midQ, t, ramp);
    nodes.mid.gain.setTargetAtTime(profile.midGainDb, t, ramp);
    nodes.high.frequency.setTargetAtTime(profile.highFreqHz, t, ramp);
    nodes.high.gain.setTargetAtTime(profile.highGainDb, t, ramp);
    nodes.lowpass.frequency.setTargetAtTime(
      Math.max(400, Math.min(20000, profile.lowpassFreqHz)),
      t,
      ramp,
    );
    nodes.lowpass.Q.setTargetAtTime(
      Math.max(0.5, Math.min(4, profile.lowpassQ)),
      t,
      ramp,
    );
    nodes.compressor.threshold.setTargetAtTime(profile.compThresholdDb, t, ramp);
    nodes.compressor.ratio.setTargetAtTime(
      Math.max(1, profile.compRatio),
      t,
      ramp,
    );
    nodes.gain.gain.setTargetAtTime(profile.makeupGain, t, ramp);
  }, []);

  const ensureDspChain = useCallback(() => {
    const el = audioRef.current;
    if (!el || hasProcessedFile || dspUnavailable) return;

    if (dspRef.current && connectedAudioElRef.current === el) {
      if (dspRef.current.ctx.state === "suspended") {
        void dspRef.current.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(el);

      const low = ctx.createBiquadFilter();
      low.type = "lowshelf";
      low.frequency.value = 110;

      const mid = ctx.createBiquadFilter();
      mid.type = "peaking";
      mid.frequency.value = 1800;
      mid.Q.value = 1.0;

      const high = ctx.createBiquadFilter();
      high.type = "highshelf";
      high.frequency.value = 8500;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 20000;
      lowpass.Q.value = 0.7;

      const compressor = ctx.createDynamicsCompressor();
      compressor.attack.value = 0.01;
      compressor.release.value = 0.16;
      compressor.knee.value = 18;

      const gain = ctx.createGain();
      gain.gain.value = 1.0;

      source.connect(low);
      low.connect(mid);
      mid.connect(high);
      high.connect(lowpass);
      lowpass.connect(compressor);
      compressor.connect(gain);
      gain.connect(ctx.destination);

      dspRef.current = { ctx, low, mid, high, lowpass, compressor, gain };
      connectedAudioElRef.current = el;
    } catch {
      setDspUnavailable(true);
    }
  }, [dspUnavailable, hasProcessedFile]);

  // Keep live DSP chain synced with A/B toggle, preset, and Mix Balance slider
  useEffect(() => {
    if (hasProcessedFile) return;
    if (!dspRef.current) return;
    applyDspProfile(abMode === "makeover" ? scaledDsp : FLAT_DSP_PROFILE);
  }, [abMode, scaledDsp, hasProcessedFile, applyDspProfile]);

  const togglePlay = () => {
    const primaryEl =
      hasProcessedFile && abMode === "makeover"
        ? processedAudioRef.current
        : audioRef.current;
    if (!primaryEl || !sourceTrack) return;

    if (!hasProcessedFile) {
      ensureDspChain();
      applyDspProfile(abMode === "makeover" ? scaledDsp : FLAT_DSP_PROFILE);
    }

    if (primaryEl.paused) {
      void primaryEl.play().catch(() => {});
      setIsPlaying(true);
    } else {
      primaryEl.pause();
      setIsPlaying(false);
    }
  };

  const switchAbMode = (nextMode: "original" | "makeover") => {
    if (nextMode === abMode) return;

    if (hasProcessedFile && audioRef.current && processedAudioRef.current) {
      const fromEl =
        abMode === "makeover" ? processedAudioRef.current : audioRef.current;
      const toEl =
        nextMode === "makeover" ? processedAudioRef.current : audioRef.current;
      const syncTime = fromEl.currentTime;
      const wasPlaying = !fromEl.paused;
      fromEl.pause();
      toEl.currentTime = syncTime;
      setCurrentTime(syncTime);
      setAbMode(nextMode);
      if (wasPlaying) {
        void toEl.play().catch(() => {});
      }
      return;
    }

    if (!hasProcessedFile && isPlaying) {
      ensureDspChain();
    }
    setAbMode(nextMode);
    applyDspProfile(nextMode === "makeover" ? scaledDsp : FLAT_DSP_PROFILE);
  };

  const seekTo = (nextSec: number) => {
    const maxDur = duration || 0;
    const clamped = Math.max(0, Math.min(maxDur || nextSec, nextSec));
    setCurrentTime(clamped);
    if (audioRef.current) audioRef.current.currentTime = clamped;
    if (processedAudioRef.current)
      processedAudioRef.current.currentTime = clamped;
  };

  const handleBarClick = (idx: number) => {
    if (!duration) return;
    const ratio = idx / Math.max(1, waveform.length - 1);
    seekTo(ratio * duration);
    const activeEl =
      hasProcessedFile && abMode === "makeover"
        ? processedAudioRef.current
        : audioRef.current;
    if (activeEl && activeEl.paused) {
      if (!hasProcessedFile) {
        ensureDspChain();
        applyDspProfile(abMode === "makeover" ? scaledDsp : FLAT_DSP_PROFILE);
      }
      void activeEl.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped && dropped.type.startsWith("audio/")) {
      handleSelectFile(dropped);
    }
  };

  const activeStemCount = stems.filter((s) => Boolean(s.file)).length;
  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const activeBarColor = abMode === "makeover" ? "#a855f7" : "#10b981";

  return (
    <section
      dir="rtl"
      className="rounded-3xl bg-gradient-to-b from-purple-950/30 via-zinc-900 to-zinc-900 border border-purple-500/30 p-5 md:p-6 space-y-6 text-right shadow-2xl"
    >
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800/90 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-purple-500/25 to-emerald-500/20 border border-purple-500/30 text-purple-300">
            <Wand2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-white">
                Mix &amp; Melody Makeover AI
              </h2>
              <span className="rounded-full bg-purple-500/15 border border-purple-500/30 px-2.5 py-0.5 text-[10px] font-bold text-purple-300">
                STUDIO BETA
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              {artistName
                ? `${artistName} · רענן מיקס, צבע סאונד וכיוונים מלודיים עם השוואת A/B בזמן אמת`
                : "העלה טראק או Stems, בחר סגנון הפקה והשווה בין המקור לגרסת ה-Makeover בזמן אמת"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={visualizerHref}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1 text-[11px] font-bold text-emerald-200 whitespace-nowrap transition"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>פתח בוויזואליזר AI</span>
          </Link>
          <FeatureHelpButton featureId="mix_makeover" />
          {sourceTrack && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-3 py-1 text-[11px] font-bold text-zinc-300 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>התחל מחדש</span>
            </button>
          )}
        </div>
      </header>

      {/* 1. Audio / Stem Upload or Library Selection */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
            <AudioLines className="w-4 h-4 text-emerald-400" />
            <span>1. בחירת רצועה או העלאת Stems</span>
          </h3>

          {artistId && (
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs">
              <button
                type="button"
                onClick={() => setSourceTab("upload")}
                className={`rounded-lg px-3 py-1 font-bold transition cursor-pointer ${
                  sourceTab === "upload"
                    ? "bg-purple-600 text-white"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                העלאה מהמחשב
              </button>
              <button
                type="button"
                onClick={() => setSourceTab("library")}
                className={`rounded-lg px-3 py-1 font-bold transition cursor-pointer ${
                  sourceTab === "library"
                    ? "bg-emerald-500 text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                מהספרייה ({libraryTracks.length})
              </button>
            </div>
          )}
        </div>

        {sourceTab === "upload" || !artistId ? (
          <div className="space-y-3">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border-2 border-dashed p-5 transition cursor-pointer ${
                isDragging
                  ? "border-emerald-400 bg-emerald-500/10"
                  : sourceTrack?.kind === "upload"
                    ? "border-emerald-500/40 bg-zinc-950"
                    : "border-purple-500/40 bg-zinc-950 hover:border-purple-400"
              }`}
            >
              <div className="flex items-center gap-3 text-right">
                <div
                  className={`p-3 rounded-2xl shrink-0 ${
                    sourceTrack?.kind === "upload"
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-purple-500/15 text-purple-300"
                  }`}
                >
                  <Upload className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {sourceTrack?.kind === "upload"
                      ? sourceTrack.title
                      : "גרור לכאן קובץ אודיו או לחץ לבחירה"}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {sourceTrack?.kind === "upload"
                      ? `${sourceTrack.formatLabel || "AUDIO"}${
                          sourceTrack.fileSizeBytes
                            ? ` · ${formatBytes(sourceTrack.fileSizeBytes)}`
                            : ""
                        } · מוכן לעיבוד והשוואת A/B (לחץ להחלפה)`
                      : "תומך ב-MP3 / WAV / M4A / FLAC · העיבוד הראשוני רץ מקומית בדפדפן"}
                  </p>
                </div>
              </div>

              <span className="rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3.5 py-2 text-xs font-bold text-zinc-100 shrink-0">
                {sourceTrack?.kind === "upload" ? "החלף קובץ" : "בחר קובץ"}
              </span>

              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
              />
            </label>

            {/* Optional multi-stem slots */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70">
              <button
                type="button"
                onClick={() => setShowStems((prev) => !prev)}
                className="w-full flex items-center justify-between px-4 py-3 text-xs font-bold text-zinc-300 hover:text-white transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-purple-400" />
                  <span>ערוצי Stems נפרדים (אופציונלי)</span>
                  {activeStemCount > 0 && (
                    <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] text-purple-300">
                      {activeStemCount}/4 מחוברים
                    </span>
                  )}
                </span>
                {showStems ? (
                  <ChevronUp className="w-4 h-4 text-zinc-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-zinc-500" />
                )}
              </button>

              {showStems && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 px-4 pb-4">
                  {stems.map((slot) => (
                    <div
                      key={slot.key}
                      className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-bold text-zinc-200 truncate">
                          {slot.labelHe}
                        </span>
                        {slot.file && (
                          <button
                            type="button"
                            onClick={() => selectStem(slot.key, null)}
                            className="text-zinc-500 hover:text-red-400 cursor-pointer"
                            title="הסר ערוץ"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <label className="block rounded-lg border border-dashed border-zinc-700 hover:border-purple-400 bg-zinc-950 px-2.5 py-2 text-center text-[10px] font-medium text-zinc-400 hover:text-white truncate cursor-pointer transition">
                        {slot.file ? slot.file.name : "בחר קובץ Stem"}
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={(e) =>
                            selectStem(slot.key, e.target.files?.[0] || null)
                          }
                        />
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-2.5">
            {loadingLibrary ? (
              <div className="flex items-center justify-center gap-2 py-4 text-xs text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                <span>טוען את השירים שלך...</span>
              </div>
            ) : libraryTracks.length === 0 ? (
              <p className="text-xs text-zinc-400 text-center py-3">
                עדיין אין שירים מוגמרים בספרייה שלך. תוכל להעלות קובץ ישירות
                בלשונית &quot;העלאה מהמחשב&quot;.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {libraryTracks.map((t) => {
                  const selected =
                    sourceTrack?.kind === "library" && sourceTrack.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectLibraryTrack(t)}
                      className={`flex items-center gap-2.5 rounded-xl border p-3 text-right transition cursor-pointer ${
                        selected
                          ? "border-emerald-400 bg-emerald-500/15 text-white"
                          : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700"
                      }`}
                    >
                      <Music2
                        className={`w-4 h-4 shrink-0 ${
                          selected ? "text-emerald-400" : "text-zinc-500"
                        }`}
                      />
                      <span className="text-xs font-bold truncate">
                        {t.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Presets & Intensity Sliders OR Reference Track Match */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-purple-400" />
            <span>2. סגנון Makeover או השוואה מול רפרנס</span>
          </h3>

          <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setControlTab("makeover")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 whitespace-nowrap transition cursor-pointer ${
                controlTab === "makeover"
                  ? "bg-purple-600 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>AI Makeover</span>
            </button>
            <button
              type="button"
              onClick={() => setControlTab("reference")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 whitespace-nowrap transition cursor-pointer ${
                controlTab === "reference"
                  ? "bg-sky-500 text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>Reference Match</span>
            </button>
          </div>
        </div>

        {controlTab === "reference" ? (
          <ReferenceTrackMatcher
            sourceTrack={sourceTrack}
            onApplyMatchedDsp={handleApplyMatchedDsp}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {MAKEOVER_PRESETS.map((preset) => {
            const active = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset.id)}
                className={`rounded-2xl border p-4 text-right transition cursor-pointer flex flex-col gap-1.5 ${
                  active
                    ? "bg-purple-600/20 border-purple-400 shadow-lg shadow-purple-500/10"
                    : "bg-zinc-950/80 border-zinc-800 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-extrabold ${
                      active ? "text-white" : "text-zinc-200"
                    }`}
                  >
                    {preset.labelHe}
                  </span>
                  <span
                    dir="ltr"
                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-mono font-bold ${preset.badgeClass}`}
                  >
                    {preset.targetLufs}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-zinc-500">
                  {preset.name}
                </span>
                <p className="text-[11px] text-zinc-400 leading-relaxed mt-0.5">
                  {preset.taglineHe}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4">
          {/* Mix Balance */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-200">
                איזון מיקס (Mix Balance)
              </span>
              <span
                dir="ltr"
                className="font-mono font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2 py-0.5"
              >
                {mixBalance}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={mixBalance}
              onChange={(e) => handleMixBalanceChange(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-zinc-500">
              <span>טבעי / עדין</span>
              <span>מאסטר מודגש ומלוטש</span>
            </div>
          </div>

          {/* Melody Variation Intensity */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-200">
                וריאציה מלודית (Melody Variation)
              </span>
              <span
                dir="ltr"
                className="font-mono font-bold text-purple-300 bg-purple-500/10 border border-purple-500/30 rounded-lg px-2 py-0.5"
              >
                {melodyVariation}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={melodyVariation}
              onChange={(e) => setMelodyVariation(Number(e.target.value))}
              className="w-full accent-purple-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-zinc-500">
              <span>נאמן למקור</span>
              <span>עיבוד יצירתי מחודש</span>
            </div>
          </div>

          <div className="md:col-span-2 pt-1">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="הערות ל-AI (אופציונלי): למשל 'פחות בוץ בבס בפזמון' או 'שמור על אווירת בלדה'..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-purple-400 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">{error}</p>
              {error.includes("GEMINI_API_KEY") && (
                <p className="text-[11px] text-red-300/90">
                  טיפ: הוסף{" "}
                  <code
                    dir="ltr"
                    className="rounded bg-zinc-950/80 px-1.5 py-0.5 font-mono text-amber-300"
                  >
                    GEMINI_API_KEY=...
                  </code>{" "}
                  לקובץ{" "}
                  <code
                    dir="ltr"
                    className="rounded bg-zinc-950/80 px-1.5 py-0.5 font-mono text-zinc-200"
                  >
                    .env.local
                  </code>{" "}
                  והפעל מחדש את שרת הפיתוח.
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-purple-300 flex items-center gap-2 min-h-[20px]">
            {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {status === "ready" && (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span>{statusMessage}</span>
          </div>

          <button
            type="button"
            disabled={isBusy || !sourceTrack}
            onClick={() => void handleRunMakeover()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 px-6 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-purple-600/20 transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {status === "analyzing"
                ? "שלב 1/2: מנתח אודיו..."
                : status === "rendering"
                  ? "שלב 2/2: בונה Makeover..."
                  : "נתח והחל Makeover AI"}
            </span>
          </button>
        </div>
          </>
        )}
      </div>

      {/* 3. A/B Comparison Player & Waveform */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/95 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-xs font-extrabold">
            <button
              type="button"
              disabled={!sourceTrack}
              onClick={() => switchAbMode("original")}
              className={`rounded-lg px-3 sm:px-4 py-1.5 whitespace-nowrap transition cursor-pointer disabled:opacity-40 ${
                abMode === "original"
                  ? "bg-emerald-500 text-zinc-950 shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              A · מקורי (Original)
            </button>
            <button
              type="button"
              disabled={!sourceTrack}
              onClick={() => switchAbMode("makeover")}
              className={`rounded-lg px-3 sm:px-4 py-1.5 whitespace-nowrap transition cursor-pointer disabled:opacity-40 ${
                abMode === "makeover"
                  ? "bg-gradient-to-l from-purple-500 to-pink-500 text-white shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              B · Makeover
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasAiDsp && !hasProcessedFile && (
              <button
                type="button"
                onClick={() => setUseAiDsp((prev) => !prev)}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                  useAiDsp
                    ? "bg-purple-500/20 border-purple-400/50 text-purple-200"
                    : "bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white"
                }`}
                title="החלף בין ה-EQ שהמליץ Gemini לבין ה-Preset הבסיסי"
              >
                {useAiDsp ? "✨ EQ מותאם Gemini" : "מצב Preset"}
              </button>
            )}
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                abMode === "makeover"
                  ? useReferenceDsp
                    ? "bg-sky-500/15 border-sky-500/30 text-sky-300"
                    : "bg-purple-500/15 border-purple-500/30 text-purple-300"
                  : "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
              }`}
            >
              {abMode === "makeover"
                ? hasProcessedFile
                  ? "קובץ מעובד"
                  : useReferenceDsp && referenceMatch
                    ? `רפרנס: ${referenceMatch.referenceLabel}`
                    : useAiDsp && hasAiDsp
                      ? "AI Custom Mix"
                      : `תצוגה חיה: ${activePreset.labelHe}`
                : "Bypass שטוח"}
            </span>
            <span
              dir="ltr"
              className="font-mono text-xs font-bold tabular-nums text-zinc-200 bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1"
            >
              {formatSec(currentTime)} / {formatSec(duration)}
            </span>
          </div>
        </div>

        {/* Hidden audio elements */}
        {sourceTrack && (
          <audio
            ref={audioRef}
            src={sourceTrack.audioUrl}
            crossOrigin={sourceTrack.kind === "library" ? "anonymous" : undefined}
            loop={isLooping}
            preload="metadata"
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onTimeUpdate={(e) => {
              if (!hasProcessedFile || abMode === "original") {
                setCurrentTime(e.currentTarget.currentTime);
              }
            }}
            onEnded={() => {
              if (!isLooping) setIsPlaying(false);
            }}
            onError={() => {
              setDspUnavailable(true);
            }}
            className="hidden"
          />
        )}

        {hasProcessedFile && result?.processedAudioUrl && (
          <audio
            ref={processedAudioRef}
            src={result.processedAudioUrl}
            loop={isLooping}
            preload="metadata"
            onTimeUpdate={(e) => {
              if (abMode === "makeover") {
                setCurrentTime(e.currentTarget.currentTime);
              }
            }}
            onEnded={() => {
              if (!isLooping) setIsPlaying(false);
            }}
            className="hidden"
          />
        )}

        {/* Interactive bar waveform */}
        <div
          dir="ltr"
          className={`relative h-20 rounded-xl border bg-zinc-900/70 px-2 sm:px-3 flex items-center gap-[2px] sm:gap-[3px] overflow-hidden select-none transition ${
            abMode === "makeover"
              ? "border-purple-500/35"
              : "border-zinc-800"
          } ${sourceTrack ? "cursor-pointer" : "opacity-40"}`}
        >
          {waveform.map((height, idx) => {
            const barPct = (idx / Math.max(1, waveform.length - 1)) * 100;
            const isPlayed = sourceTrack && barPct <= progressPct;
            return (
              <button
                key={idx}
                type="button"
                disabled={!sourceTrack}
                onClick={() => handleBarClick(idx)}
                aria-label={`דלג אל ${Math.round(barPct)}%`}
                style={{
                  height: `${height}%`,
                  backgroundColor: isPlayed ? activeBarColor : "#3f3f46",
                }}
                className="flex-1 rounded-full transition-colors duration-150 hover:opacity-80 cursor-pointer disabled:cursor-not-allowed"
              />
            );
          })}
        </div>

        {/* Transport row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!sourceTrack}
              onClick={togglePlay}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition cursor-pointer disabled:opacity-40 ${
                abMode === "makeover"
                  ? "bg-purple-500 hover:bg-purple-400 text-white"
                  : "bg-emerald-500 hover:bg-emerald-400 text-zinc-950"
              }`}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              <span>{isPlaying ? "השהה" : "נגן והשווה"}</span>
            </button>

            <button
              type="button"
              disabled={!sourceTrack}
              onClick={() => seekTo(currentTime - 3)}
              className="inline-flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-2 text-xs font-bold text-zinc-200 transition cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>-3 שנ׳</span>
            </button>

            <button
              type="button"
              disabled={!sourceTrack}
              onClick={() => setIsLooping((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
                isLooping
                  ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300"
                  : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>לופ</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              dir="ltr"
              role="group"
              aria-label="WAV bit depth"
              className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-0.5 text-[11px] font-mono font-bold"
            >
              {([16, 24] as const).map((depth) => {
                const active = bitDepth === depth;
                return (
                  <button
                    key={depth}
                    type="button"
                    disabled={!sourceTrack || isExporting}
                    onClick={() => setBitDepth(depth)}
                    title={
                      depth === 16
                        ? "16-bit PCM — איכות סטנדרטית (CD / Streaming)"
                        : "24-bit PCM — איכות אולפן גבוהה (High-Res)"
                    }
                    className={`rounded-lg px-2.5 py-1.5 whitespace-nowrap transition cursor-pointer disabled:opacity-40 ${
                      active
                        ? "bg-purple-500/25 text-purple-200 border border-purple-400/40"
                        : "text-zinc-400 hover:text-white border border-transparent"
                    }`}
                  >
                    {depth}-bit
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!sourceTrack || isExporting}
              onClick={() =>
                void exportWav(scaledDsp, decodedBufferRef.current, bitDepth)
              }
              title={`ייצא את גרסת ערוץ B באיכות ${bitDepth}-bit PCM כקובץ WAV`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/40 bg-purple-600/20 hover:bg-purple-600/30 px-3.5 py-2 text-xs font-bold text-purple-200 whitespace-nowrap transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isExporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isExporting ? "מייצא WAV..." : "ייצוא WAV"}</span>
            </button>
          </div>
        </div>

        {/* Subtle DSP status strip */}
        {sourceTrack && !hasProcessedFile && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3 text-[11px] text-zinc-400">
            <span>
              {dspUnavailable
                ? "אפקט Web Audio אינו זמין לקובץ מרוחק זה (מגבלת CORS) — השמעה נקייה פעילה."
                : "במצב B מוחל אפקט Web Audio API חי (EQ + פילטר + קומפרסיה) לפי ה-Preset ומחוון איזון המיקס."}
            </span>
            {!dspUnavailable && (
              <div
                dir="ltr"
                className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-zinc-400"
              >
                <span className="rounded-md bg-zinc-900 border border-zinc-800 px-1.5 py-0.5">
                  Low{" "}
                  {abMode === "makeover" ? scaledDsp.lowGainDb.toFixed(1) : "0.0"}
                  dB
                </span>
                <span className="rounded-md bg-zinc-900 border border-zinc-800 px-1.5 py-0.5">
                  Mid{" "}
                  {abMode === "makeover" ? scaledDsp.midGainDb.toFixed(1) : "0.0"}
                  dB (Q
                  {abMode === "makeover" ? scaledDsp.midQ.toFixed(1) : "1.0"})
                </span>
                <span className="rounded-md bg-zinc-900 border border-zinc-800 px-1.5 py-0.5">
                  High{" "}
                  {abMode === "makeover"
                    ? scaledDsp.highGainDb.toFixed(1)
                    : "0.0"}
                  dB
                </span>
                <span className="rounded-md bg-zinc-900 border border-zinc-800 px-1.5 py-0.5">
                  LP{" "}
                  {abMode === "makeover"
                    ? `${Math.round(scaledDsp.lowpassFreqHz)}Hz/Q${scaledDsp.lowpassQ.toFixed(1)}`
                    : "20000Hz"}
                </span>
                <span className="rounded-md bg-zinc-900 border border-zinc-800 px-1.5 py-0.5">
                  Comp{" "}
                  {abMode === "makeover"
                    ? `${scaledDsp.compRatio.toFixed(1)}:1`
                    : "1.0:1"}
                </span>
                <span className="rounded-md bg-zinc-900 border border-zinc-800 px-1.5 py-0.5">
                  Gain{" "}
                  {abMode === "makeover"
                    ? `${scaledDsp.makeupGain.toFixed(2)}x`
                    : "1.00x"}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. AI Analysis Insights Panel */}
      {result && (
        <div className="space-y-4 pt-2 border-t border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Disc3 className="w-4 h-4 text-sky-400" />
              <span>סיכום אבחון Gemini AI ותוכנית Makeover</span>
            </h3>
            {result.isMock ? (
              <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                תצוגת הדגמה (Mock)
              </span>
            ) : (
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                Gemini 3.5 Flash-Lite · הוחל חי על ערוץ B
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3 text-center">
              <div className="text-[10px] text-zinc-500 font-bold">BPM משוער</div>
              <div
                dir="ltr"
                className="text-lg font-black text-emerald-400 font-mono mt-0.5"
              >
                {result.analysis.detectedBpm}
              </div>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3 text-center">
              <div className="text-[10px] text-zinc-500 font-bold">סולם מזוהה</div>
              <div
                dir="ltr"
                className="text-lg font-black text-purple-300 font-mono mt-0.5"
              >
                {result.analysis.detectedKey}
              </div>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3 text-center">
              <div className="text-[10px] text-zinc-500 font-bold">יעד עוצמה</div>
              <div
                dir="ltr"
                className="text-base sm:text-lg font-black text-sky-300 font-mono mt-0.5"
              >
                {result.analysis.targetLoudnessLufs}
              </div>
            </div>
          </div>

          {/* Current frequency balance */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-2.5">
            <h4 className="text-xs font-extrabold text-sky-300">
              איזון תדרים נוכחי במיקס
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/70 p-3 space-y-1">
                <div className="text-[10px] font-bold text-emerald-400">
                  LOW · נמוכים ובס
                </div>
                <p className="text-zinc-300 leading-relaxed">
                  {result.analysis.frequencyBalance.low}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/70 p-3 space-y-1">
                <div className="text-[10px] font-bold text-amber-300">
                  MID · מיד ושירה
                </div>
                <p className="text-zinc-300 leading-relaxed">
                  {result.analysis.frequencyBalance.mid}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/70 p-3 space-y-1">
                <div className="text-[10px] font-bold text-purple-300">
                  HIGH · גבוהים ואוויר
                </div>
                <p className="text-zinc-300 leading-relaxed">
                  {result.analysis.frequencyBalance.high}
                </p>
              </div>
            </div>
          </div>

          {/* Strengths & weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl border border-emerald-500/20 bg-zinc-950 p-4 space-y-2">
              <h4 className="font-extrabold text-emerald-300">
                חוזקות שזוהו במיקס
              </h4>
              <ul className="list-disc list-inside space-y-1.5 text-zinc-300 leading-relaxed">
                {result.analysis.strengths.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-rose-500/20 bg-zinc-950 p-4 space-y-2">
              <h4 className="font-extrabold text-rose-300">
                חולשות ונקודות לליטוש
              </h4>
              <ul className="list-disc list-inside space-y-1.5 text-zinc-300 leading-relaxed">
                {result.analysis.weaknesses.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-1.5">
              <h4 className="text-xs font-extrabold text-amber-300">
                ביקורת איזון מיקס נוכחי
              </h4>
              <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                {result.analysis.mixCritique}
              </p>
            </div>
            <div className="rounded-2xl border border-purple-500/25 bg-zinc-950 p-4 space-y-1.5">
              <h4 className="text-xs font-extrabold text-purple-300">
                העיבוד שהוחל על ערוץ B
              </h4>
              <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                {result.analysis.summary}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-zinc-950 p-4 space-y-2 text-xs">
            <h4 className="font-extrabold text-emerald-300">
              המלצות מיקס ומאסטרינג
            </h4>
            <ul className="list-disc list-inside space-y-1.5 text-zinc-300 leading-relaxed">
              {result.analysis.mixSuggestions.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-extrabold text-purple-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>3 רעיונות יצירתיים למלודיה ועיבוד</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {result.analysis.melodyIdeas.map((idea, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-purple-500/25 bg-zinc-950 p-4 space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-purple-500/20 text-[11px] font-black text-purple-300">
                        {idx + 1}
                      </span>
                      <span className="rounded-full bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[10px] font-bold text-zinc-400">
                        {idea.category}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      {idea.title}
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {idea.description}
                    </p>
                  </div>
                  {idea.musicalCue && (
                    <div
                      dir="ltr"
                      className="rounded-lg border border-purple-500/20 bg-purple-500/10 px-2.5 py-1.5 font-mono text-[10px] font-bold text-purple-200"
                    >
                      {idea.musicalCue}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
