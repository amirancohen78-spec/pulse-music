"use client";

import React, { useRef, useState, useEffect } from "react";
import { Play, Pause, Volume2 } from "lucide-react";

interface HookPlayerProps {
  audioUrl: string;
  trackTitle?: string;
  accentColor?: string;
  onPlayTrack?: () => void;
}

// גבהים קבועים ליצירת מראה טבעי של גל קול (Waveform)
const WAVE_BARS = [
  35, 55, 40, 75, 90, 60, 45, 80, 100, 70, 50, 85, 95, 65, 45, 75, 90, 55, 40,
  85, 95, 75, 60, 80, 100, 65, 50, 70, 85, 55, 40, 65, 80, 50, 40, 30,
];

export default function HookPlayer({
  audioUrl,
  trackTitle = "האזנת הצצה • Hook Preview",
  accentColor = "#10b981",
  onPlayTrack,
}: HookPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasTrackedPlay, setHasTrackedPlay] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if (audio.duration > 0) {
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setProgress(0);
      setCurrentTime(0);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [audioUrl]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().catch(() => {});
      setIsPlaying(true);
      if (!hasTrackedPlay) {
        onPlayTrack?.();
        setHasTrackedPlay(true);
      }
    }
  };

  const handleBarClick = (index: number) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    const ratio = index / WAVE_BARS.length;
    audio.currentTime = ratio * audio.duration;
    setProgress(ratio * 100);
    if (!isPlaying) {
      audio.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const formatTime = (sec: number) => {
    if (!sec || Number.isNaN(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div
      dir="rtl"
      className="w-full rounded-2xl bg-zinc-900/90 backdrop-blur-md border border-zinc-800 p-4 shadow-xl space-y-3"
    >
      <audio ref={audioRef} src={audioUrl} preload="metadata" />

      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-zinc-200 flex items-center gap-1.5">
          <Volume2 className="w-4 h-4" style={{ color: accentColor }} />
          <span>{trackTitle}</span>
        </span>
        <span className="text-zinc-400 font-mono tabular-nums" dir="ltr">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* כפתור Play / Pause עם אפקט פולס בזמן ניגון */}
        <button
          type="button"
          onClick={togglePlay}
          style={{ backgroundColor: accentColor }}
          className={`w-12 h-12 rounded-full text-zinc-950 flex items-center justify-center shrink-0 shadow-lg transition-transform hover:scale-105 cursor-pointer ${
            isPlaying ? "ring-4 ring-emerald-500/30 animate-pulse" : ""
          }`}
        >
          {isPlaying ? (
            <Pause className="w-5 h-5 fill-zinc-950" />
          ) : (
            <Play className="w-5 h-5 fill-zinc-950 ml-0.5" />
          )}
        </button>

        {/* גלי קול אינטראקטיביים */}
        <div
          dir="ltr"
          className="flex-1 h-12 flex items-center justify-between gap-[3px] px-1 cursor-pointer select-none"
        >
          {WAVE_BARS.map((height, idx) => {
            const barPercent = (idx / WAVE_BARS.length) * 100;
            const isPlayed = barPercent <= progress;
            return (
              <div
                key={idx}
                onClick={() => handleBarClick(idx)}
                style={{
                  height: `${height}%`,
                  backgroundColor: isPlayed ? accentColor : "#3f3f46",
                }}
                className="flex-1 rounded-full transition-all duration-150 hover:opacity-80"
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
