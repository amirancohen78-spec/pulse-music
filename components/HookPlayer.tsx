"use client";

import { useRef, useState } from "react";
import { Play, Pause, Volume2 } from "lucide-react";

interface HookPlayerProps {
  audioUrl: string;
  onPlayTrack?: () => void;
}

export default function HookPlayer({ audioUrl, onPlayTrack }: HookPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasTracked, setHasTracked] = useState(false);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().catch(() => {});
      setIsPlaying(true);
      if (!hasTracked && onPlayTrack) {
        onPlayTrack();
        setHasTracked(true);
      }
    }
  };

  return (
    <div className="w-full rounded-2xl bg-zinc-900/90 border border-zinc-800 p-4 flex items-center justify-between gap-4">
      <audio
        ref={audioRef}
        src={audioUrl}
        onEnded={() => setIsPlaying(false)}
        preload="metadata"
      />

      <button
        type="button"
        onClick={togglePlay}
        className="w-12 h-12 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center justify-center shrink-0 transition cursor-pointer shadow-lg"
        aria-label={isPlaying ? "השהה טעימה" : "נגן טעימה"}
      >
        {isPlaying ? (
          <Pause className="w-5 h-5 fill-current" />
        ) : (
          <Play className="w-5 h-5 fill-current ml-0.5" />
        )}
      </button>

      <div className="flex-1 text-right">
        <div className="text-sm font-bold text-white flex items-center gap-1.5">
          <Volume2 className="w-4 h-4 text-emerald-400" />
          <span>האזינו לטעימה מהשיר (Hook)</span>
        </div>
        <div className="text-xs text-zinc-400">
          {isPlaying ? "מנגן כעת..." : "לחצו להשמעת הקטע המוביל"}
        </div>
      </div>
    </div>
  );
}
