"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  Radio,
  Play,
  Pause,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";

interface RadioTrack {
  id: string;
  title: string;
  audio_url: string;
  artists: {
    artist_name: string;
    artist_slug: string;
  } | null;
}

export default function PulseRadioPlayer() {
  const [playlist, setPlaylist] = useState<RadioTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("artist_tracks")
      .select("id, title, audio_url, artists(artist_name, artist_slug)")
      .eq("include_in_radio", true)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (!active || !data) return;
        const formatted = (data as unknown as RadioTrack[]).filter(
          (item) => item.audio_url,
        );
        setPlaylist(formatted);
      });

    return () => {
      active = false;
    };
  }, []);

  const currentTrack = playlist[currentIndex] || null;

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleNext = () => {
    if (playlist.length === 0) return;
    const nextIdx = (currentIndex + 1) % playlist.length;
    setCurrentIndex(nextIdx);
    setTimeout(() => {
      audioRef.current
        ?.play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }, 80);
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  if (playlist.length === 0 || !currentTrack) return null;
  return (
    <div
      dir="rtl"
      className="fixed bottom-0 inset-x-0 z-50 bg-zinc-950/95 backdrop-blur-md border-t border-purple-500/30 px-4 py-2.5 shadow-2xl"
    >
      <audio
        ref={audioRef}
        src={currentTrack.audio_url}
        onEnded={handleNext}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300 shrink-0">
            <Radio
              className={`w-4 h-4 ${isPlaying ? "animate-pulse text-emerald-400" : ""}`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 shrink-0">
                PULSE RADIO
              </span>
              <span className="text-xs font-bold text-white truncate">
                {currentTrack.title}
              </span>
            </div>

            {currentTrack.artists && (
              <Link
                href={`/${currentTrack.artists.artist_slug}`}
                className="text-[11px] text-emerald-400 hover:underline block truncate"
              >
                מאת: {currentTrack.artists.artist_name} • למעבר לעמוד האמן
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={togglePlay}
            className="w-9 h-9 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center justify-center transition cursor-pointer shadow-md"
            title={isPlaying ? "השהה רדיו" : "הפעל רדיו מוזיקאים"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 fill-zinc-950" />
            )}
          </button>

          {playlist.length > 1 && (
            <button
              type="button"
              onClick={handleNext}
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition cursor-pointer"
              title="לשיר הבא ברדיו"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleMute}
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer hidden sm:inline-flex"
            title={isMuted ? "בטל השתקה" : "השתק"}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-red-400" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
