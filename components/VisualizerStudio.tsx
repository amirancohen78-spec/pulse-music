"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Upload,
  Play,
  Pause,
  Download,
  Video,
  Square,
  Loader2,
  Palette,
  AlertCircle,
  Music2,
  Check,
  Smartphone,
  SquareIcon,
} from "lucide-react";

export interface VisualizerConcept {
  id: string;
  name: string;
  moodHe: string;
  descriptionHe: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  barStyle: "bars" | "mirrored" | "circular" | "wave";
  typographyTone: "bold" | "minimal" | "neon";
  glowIntensity: number;
}

const DEFAULT_CONCEPTS: VisualizerConcept[] = [
  {
    id: "default_emerald",
    name: "אמרלד סטודיו",
    moodHe: "נקי ומודרני",
    descriptionHe: "שילוב ירוק אמרלד על רקע גרפיט כהה בזהות Pulse Music.",
    backgroundColor: "#09090b",
    primaryColor: "#10b981",
    secondaryColor: "#06b6d4",
    accentColor: "#6ee7b7",
    barStyle: "mirrored",
    typographyTone: "bold",
    glowIntensity: 0.72,
  },
  {
    id: "default_neon",
    name: "ניאון חצות",
    moodHe: "אלקטרוני וסוחף",
    descriptionHe: "סגול ניאון וורוד עמוק עם ויזואליזר מעגלי פועם לרילס.",
    backgroundColor: "#0c0618",
    primaryColor: "#a855f7",
    secondaryColor: "#ec4899",
    accentColor: "#f3e8ff",
    barStyle: "circular",
    typographyTone: "neon",
    glowIntensity: 0.9,
  },
  {
    id: "default_amber",
    name: "זהב אקוסטי",
    moodHe: "חם ואינטימי",
    descriptionHe: "פלטת ענבר וזהב רך עם גל קול זורם לשירים רגשיים.",
    backgroundColor: "#120c07",
    primaryColor: "#f59e0b",
    secondaryColor: "#fb7185",
    accentColor: "#fde68a",
    barStyle: "wave",
    typographyTone: "minimal",
    glowIntensity: 0.55,
  },
];

interface VisualizerStudioProps {
  initialTitle?: string;
  initialArtist?: string;
  initialBpm?: string;
  initialKey?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export default function VisualizerStudio({
  initialTitle = "",
  initialArtist = "",
  initialBpm = "",
  initialKey = "",
}: VisualizerStudioProps) {
  const [title, setTitle] = useState(initialTitle || "הסינגל החדש");
  const [artist, setArtist] = useState(initialArtist || "Pulse Artist");
  const [bpm, setBpm] = useState(initialBpm || "");
  const [musicalKey, setMusicalKey] = useState(initialKey || "");
  const [moodHint, setMoodHint] = useState("");
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "9:16">("1:1");

  const [concepts, setConcepts] =
    useState<VisualizerConcept[]>(DEFAULT_CONCEPTS);
  const [selectedConceptId, setSelectedConceptId] = useState<string>(
    DEFAULT_CONCEPTS[0].id,
  );
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>("");

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const connectedAudioRef = useRef<HTMLAudioElement | null>(null);
  const destStreamRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const activeConcept =
    concepts.find((c) => c.id === selectedConceptId) ?? concepts[0];

  const canvasWidth = aspectRatio === "1:1" ? 1080 : 720;
  const canvasHeight = aspectRatio === "1:1" ? 1080 : 1280;

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const ensureAudioAnalyser = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;

    if (audioCtxRef.current && connectedAudioRef.current === el) {
      if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume();
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;

      const source = ctx.createMediaElementSource(el);
      const destStream = ctx.createMediaStreamDestination();

      source.connect(analyser);
      analyser.connect(ctx.destination);
      analyser.connect(destStream);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      sourceNodeRef.current = source;
      destStreamRef.current = destStream;
      connectedAudioRef.current = el;
    } catch {
      // Fallback: animated synthetic bars continue to render cleanly
    }
  }, []);

  // Main Canvas draw loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const freqBins = new Uint8Array(128);

    const drawFrame = (timeMs: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const t = timeMs * 0.001;
      const concept = activeConcept;

      // Read live audio FFT or compute subtle idle preview wave
      let avgEnergy = 0;
      if (analyserRef.current && isPlaying) {
        analyserRef.current.getByteFrequencyData(freqBins);
        let sum = 0;
        for (let i = 0; i < 48; i++) sum += freqBins[i];
        avgEnergy = sum / (48 * 255);
      } else {
        const speed = bpm ? Math.max(0.8, Math.min(3, Number(bpm) / 60)) : 1.3;
        for (let i = 0; i < freqBins.length; i++) {
          const val =
            (Math.sin(t * speed * 1.4 + i * 0.24) * 0.5 + 0.5) * 95 +
            (Math.cos(t * speed * 0.9 - i * 0.11) * 0.5 + 0.5) * 45 +
            20;
          freqBins[i] = Math.min(255, Math.max(12, Math.round(val)));
        }
        avgEnergy = 0.28 + Math.sin(t * speed) * 0.06;
      }

      // Background fill + radial ambient glow
      ctx.fillStyle = concept.backgroundColor;
      ctx.fillRect(0, 0, w, h);

      const pulseRadius = Math.min(w, h) * (0.45 + avgEnergy * 0.22);
      const bgGlow1 = ctx.createRadialGradient(
        w * 0.5,
        h * 0.44,
        10,
        w * 0.5,
        h * 0.44,
        pulseRadius,
      );
      bgGlow1.addColorStop(
        0,
        `${concept.primaryColor}${Math.round(concept.glowIntensity * 85)
          .toString(16)
          .padStart(2, "0")}`,
      );
      bgGlow1.addColorStop(
        0.55,
        `${concept.secondaryColor}${Math.round(concept.glowIntensity * 38)
          .toString(16)
          .padStart(2, "0")}`,
      );
      bgGlow1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bgGlow1;
      ctx.fillRect(0, 0, w, h);

      // Subtle studio vignette + inner border frame
      ctx.strokeStyle = `${concept.accentColor}26`;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 28, 28, w - 56, h - 56, 36);
      ctx.stroke();

      // Top metadata badge
      const metaParts = [
        bpm ? `${bpm} BPM` : null,
        musicalKey ? musicalKey : null,
      ].filter(Boolean);
      const topBadge = metaParts.length > 0 ? metaParts.join("  •  ") : "PULSE MUSIC STUDIO";
      ctx.save();
      ctx.font = `700 ${aspectRatio === "1:1" ? 20 : 18}px ui-monospace, SFMono-Regular, monospace`;
      ctx.textAlign = "center";
      ctx.fillStyle = `${concept.accentColor}cc`;
      ctx.fillText(topBadge, w / 2, aspectRatio === "1:1" ? 86 : 112);
      ctx.restore();

      // Visualizer geometry centered in canvas
      const centerY = aspectRatio === "1:1" ? h * 0.47 : h * 0.46;
      const barGrad = ctx.createLinearGradient(0, centerY - 220, w, centerY + 220);
      barGrad.addColorStop(0, concept.primaryColor);
      barGrad.addColorStop(0.5, concept.secondaryColor);
      barGrad.addColorStop(1, concept.accentColor);

      ctx.save();
      ctx.shadowColor = concept.primaryColor;
      ctx.shadowBlur = 14 + concept.glowIntensity * 24;

      if (concept.barStyle === "circular") {
        const radius = Math.min(w, h) * (aspectRatio === "1:1" ? 0.19 : 0.21);
        const count = 64;
        ctx.lineWidth = aspectRatio === "1:1" ? 6 : 5;
        ctx.lineCap = "round";
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
          const amp = (freqBins[i % 80] / 255) * (radius * 0.85);
          const x1 = w / 2 + Math.cos(angle) * radius;
          const y1 = centerY + Math.sin(angle) * radius;
          const x2 = w / 2 + Math.cos(angle) * (radius + 10 + amp);
          const y2 = centerY + Math.sin(angle) * (radius + 10 + amp);
          ctx.strokeStyle = i % 2 === 0 ? concept.primaryColor : concept.secondaryColor;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        // Core glowing disc
        ctx.beginPath();
        ctx.arc(w / 2, centerY, radius - 14, 0, Math.PI * 2);
        ctx.strokeStyle = `${concept.accentColor}66`;
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (concept.barStyle === "wave") {
        const span = w * 0.78;
        const startX = (w - span) / 2;
        const pts = 56;
        ctx.lineWidth = 6;
        ctx.strokeStyle = barGrad;
        ctx.beginPath();
        for (let i = 0; i < pts; i++) {
          const px = startX + (i / (pts - 1)) * span;
          const norm = freqBins[Math.floor((i / pts) * 64)] / 255;
          const py =
            centerY + Math.sin(i * 0.38 + t * 2.4) * (25 + norm * 160);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 3;
        ctx.strokeStyle = concept.accentColor;
        ctx.beginPath();
        for (let i = 0; i < pts; i++) {
          const px = startX + (i / (pts - 1)) * span;
          const norm = freqBins[Math.floor((i / pts) * 64)] / 255;
          const py =
            centerY - Math.sin(i * 0.38 + t * 2.0) * (18 + norm * 115);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else {
        // "bars" or "mirrored"
        const barCount = 44;
        const totalWidth = w * 0.78;
        const gap = aspectRatio === "1:1" ? 7 : 5;
        const barWidth = Math.max(4, (totalWidth - gap * (barCount - 1)) / barCount);
        const startX = (w - totalWidth) / 2;
        const maxBarH = aspectRatio === "1:1" ? 310 : 340;
        ctx.fillStyle = barGrad;

        for (let i = 0; i < barCount; i++) {
          const binIdx = Math.min(80, Math.floor((i / barCount) * 72));
          const norm = freqBins[binIdx] / 255;
          const bh = Math.max(12, norm * maxBarH);
          const x = startX + i * (barWidth + gap);
          if (concept.barStyle === "mirrored") {
            drawRoundedRect(ctx, x, centerY - bh / 2, barWidth, bh, barWidth / 2);
          } else {
            const baseline = centerY + maxBarH * 0.45;
            drawRoundedRect(ctx, x, baseline - bh, barWidth, bh, barWidth / 2);
          }
          ctx.fill();
        }
      }
      ctx.restore();

      // Title & artist overlay (safe RTL/Hebrew + Latin rendering)
      const titleY = aspectRatio === "1:1" ? h - 185 : h - 245;
      const artistY = aspectRatio === "1:1" ? h - 122 : h - 178;

      ctx.save();
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      const titleWeight = concept.typographyTone === "minimal" ? "500" : "900";
      const titleSize = aspectRatio === "1:1" ? 74 : 58;
      ctx.font = `${titleWeight} ${titleSize}px Heebo, Arial, sans-serif`;

      if (concept.typographyTone === "neon") {
        ctx.shadowColor = concept.primaryColor;
        ctx.shadowBlur = 24;
      }

      ctx.fillStyle = "#ffffff";
      ctx.fillText(title.trim() || "סינגל חדש", w / 2, titleY, w - 110);

      ctx.shadowBlur = 0;
      ctx.font = `700 ${aspectRatio === "1:1" ? 34 : 30}px Heebo, Arial, sans-serif`;
      ctx.fillStyle = concept.accentColor;
      ctx.fillText(artist.trim() || "Pulse Artist", w / 2, artistY, w - 120);

      ctx.font = `600 18px ui-monospace, SFMono-Regular, monospace`;
      ctx.fillStyle = "rgba(255,255,255,0.42)";
      ctx.fillText("PULSE MUSIC", w / 2, h - 56);
      ctx.restore();

      raf = requestAnimationFrame(drawFrame);
    };

    raf = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(raf);
  }, [activeConcept, aspectRatio, bpm, isPlaying, musicalKey, title, artist]);

  const handleAudioSelect = (file: File | null) => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setIsPlaying(false);
    setAudioFile(file);
    if (!file) {
      setAudioUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setAudioUrl(url);
    if (!initialTitle && title === "הסינגל החדש") {
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !audioUrl) return;
    ensureAudioAnalyser();
    if (el.paused) {
      void el.play().catch(() => {});
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleGenerateConcepts = async () => {
    setErrorMsg(null);
    setGenerating(true);
    setStatusMsg("Gemini יוצר 3 קונספטים ויזואליים ופלטות צבע מותאמות לשיר...");

    try {
      const res = await fetch("/api/visualizer-concepts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          artist,
          bpm: bpm ? Number(bpm) : null,
          musicalKey: musicalKey || null,
          moodHint: moodHint || null,
        }),
      });
      const data = (await res.json()) as {
        concepts?: VisualizerConcept[];
        error?: string;
      };
      if (!res.ok || !data.concepts?.length) {
        throw new Error(data.error || "שגיאה ביצירת קונספטים ויזואליים.");
      }
      setConcepts(data.concepts);
      setSelectedConceptId(data.concepts[0].id);
      setStatusMsg("נוצרו 3 קונספטים חדשים! בחר אחד לתצוגה וייצוא.");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "שגיאה ביצירת קונספטים.",
      );
      setStatusMsg("");
    } finally {
      setGenerating(false);
    }
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const safeTitle =
      (title || "cover").replace(/[\\/:*?"<>|]/g, "").trim() || "cover";
    const suffix = aspectRatio === "1:1" ? "square" : "reel-9x16";
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeTitle}-${suffix}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setStatusMsg(`תמונת PNG (${suffix}) יוצאה והורדה בהצלחה!`);
  };

  const stopRecording = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleToggleRecord = () => {
    if (isRecording) {
      stopRecording();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === "undefined") {
      setErrorMsg("הדפדפן שלך אינו תומך בהקלטת וידאו ישירה (MediaRecorder).");
      return;
    }

    setErrorMsg(null);
    const canvasStream = canvas.captureStream(30);

    // Mix in live audio track when an audio file is loaded
    if (audioRef.current && audioUrl) {
      ensureAudioAnalyser();
      if (destStreamRef.current) {
        destStreamRef.current.stream
          .getAudioTracks()
          .forEach((track) => canvasStream.addTrack(track));
      }
      if (audioRef.current.paused) {
        void audioRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    }

    const mimeOptions = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    const mimeType =
      mimeOptions.find((m) => MediaRecorder.isTypeSupported(m)) || "";

    recordedChunksRef.current = [];
    const recorder = mimeType
      ? new MediaRecorder(canvasStream, { mimeType })
      : new MediaRecorder(canvasStream);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        recordedChunksRef.current.push(ev.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, {
        type: mimeType || "video/webm",
      });
      const url = URL.createObjectURL(blob);
      const safeTitle =
        (title || "visualizer").replace(/[\\/:*?"<>|]/g, "").trim() ||
        "visualizer";
      const suffix = aspectRatio === "1:1" ? "square" : "reel";
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeTitle}-${suffix}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatusMsg(`קליפ הווידאו (${suffix}.webm) הורד בהצלחה!`);
    };

    mediaRecorderRef.current = recorder;
    recorder.start(250);
    setRecordingSeconds(0);
    setIsRecording(true);
    setStatusMsg("מקליט קליפ ויזואלי בזמן אמת... לחץ 'עצור הקלטה' לסיום.");
    recordTimerRef.current = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/90 p-5 space-y-4 shadow-xl">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Music2 className="w-4 h-4 text-emerald-400" />
              <span>1. פרטי השיר ואודיו</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400">
                  שם השיר
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400">
                  שם האמן
                </label>
                <input
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400">
                  BPM (אופציונלי)
                </label>
                <input
                  dir="ltr"
                  type="number"
                  value={bpm}
                  onChange={(e) => setBpm(e.target.value)}
                  placeholder="120"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white font-mono focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400">
                  סולם (אופציונלי)
                </label>
                <input
                  dir="ltr"
                  value={musicalKey}
                  onChange={(e) => setMusicalKey(e.target.value)}
                  placeholder="A minor"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white font-mono focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-zinc-400">
                כיוון אווירה ל-AI (אופציונלי)
              </label>
              <input
                value={moodHint}
                onChange={(e) => setMoodHint(e.target.value)}
                placeholder="למשל: מינימליסטי לילי / פופ קייצי / דרמטי..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-purple-400 focus:outline-none"
              />
            </div>

            <label className="flex items-center justify-between gap-2 rounded-2xl border border-dashed border-purple-500/40 bg-zinc-950 hover:border-purple-400 px-4 py-3 text-xs cursor-pointer transition">
              <span className="flex items-center gap-2 text-zinc-200 truncate">
                <Upload className="w-4 h-4 text-purple-400 shrink-0" />
                <span className="truncate">
                  {audioFile
                    ? audioFile.name
                    : "העלה אודיו לסנכרון גלי קול בזמן אמת"}
                </span>
              </span>
              <span className="text-[10px] font-bold text-purple-300 whitespace-nowrap">
                {audioFile ? "החלף" : "בחר"}
              </span>
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => handleAudioSelect(e.target.files?.[0] || null)}
              />
            </label>

            {audioUrl && (
              <div className="flex items-center gap-2">
                <audio
                  ref={audioRef}
                  src={audioUrl}
                  onEnded={() => {
                    setIsPlaying(false);
                    if (isRecording) stopRecording();
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={togglePlay}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-2.5 text-xs font-black text-zinc-950 transition cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                  <span>{isPlaying ? "השהה השמעה" : "נגן וסנכרן גלי קול"}</span>
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerateConcepts()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-purple-600/20 transition cursor-pointer disabled:opacity-50"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {generating
                  ? "Gemini מעצב 3 קונספטים..."
                  : "צור 3 קונספטים ויזואליים עם AI"}
              </span>
            </button>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
            {statusMsg && !errorMsg && (
              <p className="text-[11px] font-bold text-emerald-300">
                {statusMsg}
              </p>
            )}
          </div>

          {/* Concept Selector */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/90 p-5 space-y-3 shadow-xl">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Palette className="w-4 h-4 text-purple-400" />
              <span>2. בחר קונספט ויזואלי</span>
            </h2>
            <div className="space-y-2.5">
              {concepts.map((c) => {
                const active = c.id === activeConcept.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedConceptId(c.id)}
                    className={`w-full text-right rounded-2xl border p-3.5 transition cursor-pointer space-y-1.5 ${
                      active
                        ? "border-purple-400 bg-purple-600/15"
                        : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-white">
                          {c.name}
                        </span>
                        <span className="rounded-full bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                          {c.moodHe}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {[
                          c.backgroundColor,
                          c.primaryColor,
                          c.secondaryColor,
                          c.accentColor,
                        ].map((hex, idx) => (
                          <span
                            key={idx}
                            style={{ backgroundColor: hex }}
                            className="w-3.5 h-3.5 rounded-full border border-white/20"
                          />
                        ))}
                        {active && (
                          <Check className="w-3.5 h-3.5 text-emerald-400 mr-1" />
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      {c.descriptionHe}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Canvas Preview & Export Column */}
        <div className="lg:col-span-7 rounded-3xl border border-purple-500/30 bg-zinc-900/90 p-5 space-y-4 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAspectRatio("1:1")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 whitespace-nowrap transition cursor-pointer ${
                  aspectRatio === "1:1"
                    ? "bg-emerald-500 text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <SquareIcon className="w-3.5 h-3.5" />
                <span>1:1 עטיפה</span>
              </button>
              <button
                type="button"
                onClick={() => setAspectRatio("9:16")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 whitespace-nowrap transition cursor-pointer ${
                  aspectRatio === "9:16"
                    ? "bg-purple-600 text-white"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>9:16 רילס / טיקטוק</span>
              </button>
            </div>

            <span
              dir="ltr"
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-mono text-zinc-400"
            >
              {canvasWidth}×{canvasHeight}
            </span>
          </div>

          <div className="flex justify-center rounded-2xl border border-zinc-800 bg-zinc-950 p-3 sm:p-5">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              className={`rounded-2xl shadow-2xl border border-white/10 ${
                aspectRatio === "1:1"
                  ? "w-full max-w-[460px] aspect-square"
                  : "w-full max-w-[300px] aspect-[9/16]"
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleExportPng}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-2.5 text-xs font-extrabold text-emerald-300 whitespace-nowrap transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>ייצוא עטיפה (PNG)</span>
            </button>

            <button
              type="button"
              onClick={handleToggleRecord}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${
                isRecording
                  ? "bg-rose-600 hover:bg-rose-500 text-white animate-pulse"
                  : "bg-purple-600 hover:bg-purple-500 text-white"
              }`}
            >
              {isRecording ? (
                <Square className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Video className="w-4 h-4" />
              )}
              <span>
                {isRecording
                  ? `עצור ושמור WebM (${recordingSeconds}s)`
                  : "הקלט קליפ WebM"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
