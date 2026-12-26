"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Play,
  Pause,
  Sliders,
  Download,
  Lock,
  WifiOff,
  MicOff,
} from "lucide-react";
import {
  toggleTrackOffline,
  isTrackOffline,
  createPlaybackWavUrl,
} from "./studioAudio";

export interface StudioTrack {
  id: string;
  title: string;
  audio_url: string;
}

interface Props {
  track: StudioTrack | null;
  isOpen: boolean;
  onClose: () => void;
  isOwner?: boolean;
  accentHex?: string;
}

export const StudioAndPlaybackModal: React.FC<Props> = ({
  track,
  isOpen,
  onClose,
  isOwner = false,
  accentHex = "#10b981",
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const bassRef = useRef<BiquadFilterNode | null>(null);
  const vocalRef = useRef<BiquadFilterNode | null>(null);
  const highRef = useRef<BiquadFilterNode | null>(null);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [stems, setStems] = useState({
    vocals: 100,
    drums: 100,
    bass: 100,
    other: 100,
  });
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [bpm, setBpm] = useState(120);
  const [metro, setMetro] = useState(false);
  const [taps, setTaps] = useState<number[]>([]);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (track?.audio_url) {
      isTrackOffline(track.audio_url).then((res) => {
        if (active) setOffline(res);
      });
    }
    return () => {
      active = false;
    };
  }, [track?.audio_url]);

  const initAudio = () => {
    if (!audioRef.current || ctxRef.current) return;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new Ctx();
    const src = ctx.createMediaElementSource(audioRef.current);

    const bass = ctx.createBiquadFilter();
    bass.type = "lowshelf";
    bass.frequency.value = 200;

    const vocal = ctx.createBiquadFilter();
    vocal.type = "peaking";
    vocal.frequency.value = 1800;
    vocal.Q.value = 1.2;

    const high = ctx.createBiquadFilter();
    high.type = "highshelf";
    high.frequency.value = 5000;

    src.connect(bass);
    bass.connect(vocal);
    vocal.connect(high);
    high.connect(ctx.destination);

    ctxRef.current = ctx;
    bassRef.current = bass;
    vocalRef.current = vocal;
    highRef.current = high;
  };

  useEffect(() => {
    if (bassRef.current)
      bassRef.current.gain.value = ((stems.bass - 100) / 100) * 18;
    if (vocalRef.current)
      vocalRef.current.gain.value = ((stems.vocals - 100) / 100) * 22;
    if (highRef.current)
      highRef.current.gain.value =
        (((stems.drums + stems.other) / 2 - 100) / 100) * 15;
  }, [stems]);

  useEffect(() => {
    if (!metro) return;
    const id = setInterval(
      () => {
        const ctx = ctxRef.current || new AudioContext();
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = 950;
        g.gain.setValueAtTime(0.2, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      },
      (60 / bpm) * 1000,
    );
    return () => clearInterval(id);
  }, [metro, bpm]);

  if (!isOpen || !track) return null;
  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
    >
      <div className="w-full max-w-xl rounded-3xl bg-zinc-900 border border-zinc-800 text-white p-5 space-y-4 max-h-[90vh] overflow-y-auto text-right">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <span
              style={{ color: accentHex }}
              className="text-xs font-extrabold flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" /> מצב סטודיו, אימון ואופליין
            </span>
            <h2 className="text-lg font-extrabold">{track.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <audio
          ref={audioRef}
          src={track.audio_url}
          crossOrigin="anonymous"
          onTimeUpdate={() => {
            if (!audioRef.current) return;
            const now = audioRef.current.currentTime;
            setTime(now);
            if (loopA !== null && loopB !== null && now >= loopB)
              audioRef.current.currentTime = loopA;
          }}
          onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
          onEnded={() => setPlaying(false)}
        />

        {isOwner && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/40 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-amber-300 text-xs font-extrabold">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" /> כספת פלייבק אישית (גלוי לך
                בלבד)
              </span>
              <span>הרשאת יוצר</span>
            </div>
            {!playbackUrl ? (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const url = await createPlaybackWavUrl(track.audio_url);
                  setPlaybackUrl(url);
                  setBusy(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 text-zinc-950 font-extrabold text-xs cursor-pointer"
              >
                <MicOff className="w-3.5 h-3.5" />
                <span>
                  {busy ? "מייצר פלייבק..." : "צור פלייבק להופעה (ללא שירה)"}
                </span>
              </button>
            ) : (
              <a
                href={playbackUrl}
                download={`${track.title}-Playback.wav`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 font-extrabold text-xs"
              >
                <Download className="w-3.5 h-3.5" /> הורד פלייבק למכשיר (WAV)
              </a>
            )}
          </div>
        )}

        <div className="flex items-center justify-between rounded-2xl bg-zinc-950 p-3 border border-zinc-800">
          <div className="flex items-center gap-2 text-xs font-bold">
            <WifiOff
              className={`w-4 h-4 ${offline ? "text-emerald-400" : "text-zinc-500"}`}
            />
            <span>
              {offline ? "זמין להופעה באופליין" : "שמור להופעה ללא אינטרנט"}
            </span>
          </div>
          <button
            type="button"
            onClick={async () =>
              setOffline(await toggleTrackOffline(track.audio_url))
            }
            style={!offline ? { backgroundColor: accentHex } : undefined}
            className={`px-3 py-1 rounded-xl text-xs font-extrabold cursor-pointer ${
              offline
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "text-zinc-950"
            }`}
          >
            {offline ? "✓ שמור באופליין" : "שמור לאופליין"}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { k: "vocals", l: "🎤 שירה" },
            { k: "drums", l: "🥁 תופים" },
            { k: "bass", l: "🎸 בס" },
            { k: "other", l: "🎹 כלים" },
          ].map((item) => {
            const v = stems[item.k as keyof typeof stems];
            return (
              <div
                key={item.k}
                className="rounded-xl bg-zinc-950 p-2.5 border border-zinc-800 text-center space-y-1.5"
              >
                <div className="text-xs font-bold">{item.l}</div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={v}
                  onChange={(e) =>
                    setStems({ ...stems, [item.k]: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-400"
                />
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setStems({ ...stems, [item.k]: v === 0 ? 100 : 0 })
                    }
                    className={`flex-1 rounded py-0.5 text-[10px] font-bold cursor-pointer ${v === 0 ? "bg-rose-500" : "bg-zinc-800"}`}
                  >
                    השתק
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStems({
                        vocals: item.k === "vocals" ? 100 : 0,
                        drums: item.k === "drums" ? 100 : 0,
                        bass: item.k === "bass" ? 100 : 0,
                        other: item.k === "other" ? 100 : 0,
                      })
                    }
                    className="flex-1 rounded bg-zinc-800 py-0.5 text-[10px] font-bold text-amber-400 cursor-pointer"
                  >
                    סולו
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-zinc-950 p-3.5 border border-zinc-800 space-y-2.5">
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={time}
            onChange={(e) => {
              const t = Number(e.target.value);
              setTime(t);
              if (audioRef.current) audioRef.current.currentTime = t;
            }}
            className="w-full accent-emerald-400"
          />
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>
              {Math.floor(time / 60)}:
              {String(Math.floor(time % 60)).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => {
                if (!audioRef.current) return;
                initAudio();
                if (ctxRef.current?.state === "suspended")
                  ctxRef.current.resume();
                if (playing) {
                  audioRef.current.pause();
                } else {
                  audioRef.current.play();
                }
                setPlaying(!playing);
              }}
              style={{ backgroundColor: accentHex }}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-zinc-950 font-extrabold cursor-pointer"
            >
              {playing ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              <span>{playing ? "השהה" : "נגן אימון"}</span>
            </button>
            <span>
              {Math.floor(duration / 60)}:
              {String(Math.floor(duration % 60)).padStart(2, "0")}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="rounded-xl bg-zinc-950 p-2.5 border border-zinc-800 space-y-1.5">
            <div className="text-[11px] font-bold text-zinc-400">
              לופר (A-B)
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setLoopA(time)}
                className={`flex-1 rounded py-1 text-[11px] font-bold cursor-pointer ${loopA !== null ? "bg-emerald-600" : "bg-zinc-800"}`}
              >
                {loopA !== null ? `A:${loopA.toFixed(0)}s` : "A"}
              </button>
              <button
                type="button"
                onClick={() => setLoopB(time)}
                className={`flex-1 rounded py-1 text-[11px] font-bold cursor-pointer ${loopB !== null ? "bg-emerald-600" : "bg-zinc-800"}`}
              >
                {loopB !== null ? `B:${loopB.toFixed(0)}s` : "B"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoopA(null);
                  setLoopB(null);
                }}
                className="rounded bg-zinc-800 px-2 py-1 text-[11px] cursor-pointer"
              >
                נקה
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-zinc-950 p-2.5 border border-zinc-800 space-y-1.5">
            <div className="text-[11px] font-bold text-zinc-400">
              מהירות (Pitch שמור)
            </div>
            <div className="flex gap-1">
              {[0.5, 0.75, 1, 1.1].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setSpeed(r);
                    if (audioRef.current) {
                      audioRef.current.playbackRate = r;
                      audioRef.current.preservesPitch = true;
                    }
                  }}
                  className={`flex-1 rounded py-1 text-[11px] font-bold cursor-pointer ${speed === r ? "bg-sky-500 text-zinc-950" : "bg-zinc-800"}`}
                >
                  {Math.round(r * 100)}%
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-zinc-950 p-2.5 border border-zinc-800 space-y-1.5">
            <div className="text-[11px] font-bold text-zinc-400">
              מטרונום ({bpm} BPM)
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setMetro(!metro)}
                className={`flex-1 rounded py-1 text-[11px] font-bold cursor-pointer ${metro ? "bg-emerald-600" : "bg-zinc-800"}`}
              >
                {metro ? "פועל" : "הפעל"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = Date.now();
                  const next = [...taps, now].slice(-4);
                  setTaps(next);
                  if (next.length >= 2) {
                    const avg =
                      next
                        .slice(1)
                        .map((t, i) => t - next[i])
                        .reduce((a, b) => a + b, 0) /
                      (next.length - 1);
                    const b = Math.round(60000 / avg);
                    if (b >= 40 && b <= 240) setBpm(b);
                  }
                }}
                className="flex-1 rounded bg-zinc-800 py-1 text-[11px] font-bold text-amber-400 cursor-pointer"
              >
                Tap
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
