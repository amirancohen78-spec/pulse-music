"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Film,
  MicOff,
  Play,
  Square,
  Download,
  Sparkles,
  Music,
  Video,
  CheckCircle2,
  Loader2,
  MousePointerClick,
  Eye,
} from "lucide-react";
import { FeatureHelpButton } from "./SmartFeatureAssistant";

interface SyncedLine {
  text: string;
  time: number;
  endTime?: number;
}

type TextPosition = "top" | "center" | "bottom";
type FontStyleKey =
  | "modern"
  | "handwriting_letter"
  | "handwriting_flow"
  | "classic"
  | "cinema";
type VideoMoodKey = "none" | "cinematic" | "bw" | "vintage";
type VideoOverlayKey = "none" | "sparkles" | "stage_glow";

const FONT_OPTIONS: Record<
  FontStyleKey,
  { label: string; cssStyle: React.CSSProperties; fontFamilyName: string }
> = {
  modern: {
    label: "מודרני עבה",
    cssStyle: { fontWeight: 900 },
    fontFamilyName: "sans-serif",
  },
  handwriting_letter: {
    label: "כתב יד עגול ומודרני ✍️",
    cssStyle: {
      fontFamily: 'var(--font-playpen), "Playpen Sans Hebrew", cursive',
      fontWeight: 600,
    },
    fontFamilyName: "Playpen Sans Hebrew",
  },
  handwriting_flow: {
    label: "כתב יד אמנותי גבוה ✨",
    cssStyle: {
      fontFamily: 'var(--font-amatic), "Amatic SC", cursive',
      fontWeight: 700,
    },
    fontFamilyName: "Amatic SC",
  },
  classic: {
    label: "קלאסי יוקרתי",
    cssStyle: { fontFamily: "Georgia, serif", fontWeight: 800 },
    fontFamilyName: "Georgia",
  },
  cinema: {
    label: "קולנועי / מכונת כתיבה",
    cssStyle: { fontFamily: '"Courier New", monospace', fontWeight: 700 },
    fontFamilyName: "Courier New",
  },
};

const MOOD_OPTIONS: Record<VideoMoodKey, { label: string; filter: string }> = {
  none: { label: "מקורי", filter: "none" },
  cinematic: {
    label: "קולנועי דרמטי",
    filter: "contrast(1.2) saturate(1.15) brightness(0.88)",
  },
  bw: { label: "שחור-לבן", filter: "grayscale(1) contrast(1.25)" },
  vintage: {
    label: "חם ווינטג׳",
    filter: "sepia(0.35) contrast(1.1) saturate(1.2)",
  },
};

const COLOR_OPTIONS = [
  { label: "לבן צח", value: "#ffffff" },
  { label: "זהב יוקרתי", value: "#fbbf24" },
  { label: "ירוק ניאון", value: "#34d399" },
  { label: "תכלת חשמלי", value: "#38bdf8" },
  { label: "שחור (לרקע בהיר)", value: "#09090b" },
];

export default function AiLyricKaraokeStudio({
  defaultArtistName = "",
}: {
  defaultArtistName?: string;
}) {
  const [songTitle, setSongTitle] = useState("");
  const [artistName, setArtistName] = useState(defaultArtistName);
  const [credits, setCredits] = useState("");
  const [rawLyrics, setRawLyrics] = useState("");

  const [audioFileObj, setAudioFileObj] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [audioName, setAudioName] = useState("");
  const [videoName, setVideoName] = useState("");

  const [syncedLines, setSyncedLines] = useState<SyncedLine[]>([]);
  const [isAiSyncing, setIsAiSyncing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncIndex, setSyncIndex] = useState(0);

  const [previewMode, setPreviewMode] = useState<"lyric" | "karaoke" | null>(
    null,
  );
  const [previewTime, setPreviewTime] = useState(0);
  const [previewDuration, setPreviewDuration] = useState(30);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const [clipDurationLimit, setClipDurationLimit] = useState<"full" | "30s">(
    "full",
  );
  const [textPosition, setTextPosition] = useState<TextPosition>("bottom");
  const [textColor, setTextColor] = useState<string>("#ffffff");
  const [fontStyle, setFontStyle] = useState<FontStyleKey>("modern");
  const [videoMood, setVideoMood] = useState<VideoMoodKey>("none");
  const [videoOverlay, setVideoOverlay] = useState<VideoOverlayKey>("none");

  const [renderingMode, setRenderingMode] = useState<
    "lyric" | "karaoke" | null
  >(null);
  const [progress, setProgress] = useState(0);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputLabel, setOutputLabel] = useState("");

  const syncAudioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const linesList = rawLyrics
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!previewMode) return;
    let rafId = 0;
    const tick = () => {
      if (previewAudioRef.current) {
        setPreviewTime(previewAudioRef.current.currentTime);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [previewMode]);

  const handleAudioSelect = (file?: File) => {
    if (!file) return;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioFileObj(file);
    setAudioUrl(URL.createObjectURL(file));
    setAudioName(file.name);
    if (!songTitle) setSongTitle(file.name.replace(/\.[^/.]+$/, ""));
  };

  const handleVideoSelect = (file?: File) => {
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(URL.createObjectURL(file));
    setVideoName(file.name);
  };

  const compressAudioForAi = async (file: File): Promise<Blob> => {
    const arrayBuffer = await file.arrayBuffer();
    const audioCtx = new AudioContext();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    await audioCtx.close();

    const targetRate = 10000;
    const maxDuration = Math.min(audioBuffer.duration, 360);
    const length = Math.ceil(maxDuration * targetRate);
    const offlineCtx = new OfflineAudioContext(1, length, targetRate);
    const source = offlineCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offlineCtx.destination);
    source.start(0);
    const rendered = await offlineCtx.startRendering();

    const samples = rendered.getChannelData(0);
    const wavBuffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(wavBuffer);
    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++)
        view.setUint8(offset + i, str.charCodeAt(i));
    };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, targetRate, true);
    view.setUint32(28, targetRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, samples.length * 2, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++, offset += 2) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([wavBuffer], { type: "audio/wav" });
  };
  const handleAiAutoSync = async () => {
    if (!audioFileObj || linesList.length === 0) {
      alert("אנא העלה קובץ שיר והזן את מילות השיר לפני הסנכרון האוטומטי.");
      return;
    }
    setIsAiSyncing(true);
    try {
      const audioEl = document.createElement("audio");
      audioEl.src = audioUrl!;
      await new Promise<void>((r) => {
        if (audioEl.readyState >= 1) r();
        else audioEl.onloadedmetadata = () => r();
      });

      const lightAudioBlob = await compressAudioForAi(audioFileObj);
      const formData = new FormData();
      formData.append("audio", lightAudioBlob, "compressed.wav");
      formData.append("lyrics", rawLyrics);
      formData.append("duration", String(audioEl.duration || 0));

      const res = await fetch("/api/sync-lyrics", {
        method: "POST",
        body: formData,
      });
      const rawResText = await res.text();
      let data: { syncedLines?: SyncedLine[]; error?: string } = {};
      try {
        data = JSON.parse(rawResText);
      } catch {
        throw new Error(
          res.status === 413
            ? "קובץ השיר כבד מדי לשרת (מעל 4.5MB)"
            : `שגיאת שרת (${res.status}): ${rawResText.slice(0, 80)}`,
        );
      }
      if (!res.ok || !Array.isArray(data.syncedLines)) {
        throw new Error(data.error || "שגיאה בסנכרון");
      }
      setSyncedLines(data.syncedLines);
      alert("✨ Gemini סנכרן את כל המילים לשיר (כולל הפסקות בין בתים) בהצלחה!");
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "שגיאה לא ידועה";
      alert(`שגיאת סנכרון AI: ${msg}`);
    } finally {
      setIsAiSyncing(false);
    }
  };

  const startLiveSync = () => {
    if (!audioUrl || linesList.length === 0) {
      alert("אנא העלה קובץ שיר והזן את מילות השיר לפני הסנכרון.");
      return;
    }
    setPreviewMode(null);
    setSyncedLines([]);
    setSyncIndex(0);
    setIsSyncing(true);
    if (syncAudioRef.current) {
      syncAudioRef.current.currentTime = 0;
      void syncAudioRef.current.play();
    }
  };

  const handleTapNextLine = () => {
    if (!isSyncing || !syncAudioRef.current) return;
    const adjustedTime = Math.max(0, syncAudioRef.current.currentTime - 0.35);
    const lineText = linesList[syncIndex];
    if (!lineText) return;

    setSyncedLines((prev) => [...prev, { text: lineText, time: adjustedTime }]);
    if (syncIndex + 1 >= linesList.length) {
      setIsSyncing(false);
      syncAudioRef.current.pause();
    } else {
      setSyncIndex((prev) => prev + 1);
    }
  };

  const handlePreviewTapSync = () => {
    if (!previewMode || !previewAudioRef.current) return;
    const adjustedTime = Math.max(
      0,
      previewAudioRef.current.currentTime - 0.35,
    );
    const nextIdx = syncedLines.length;
    if (nextIdx >= linesList.length) return;
    setSyncedLines((prev) => [
      ...prev,
      { text: linesList[nextIdx], time: adjustedTime },
    ]);
  };

  useEffect(() => {
    if (!previewMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "INPUT"
      ) {
        e.preventDefault();
        handlePreviewTapSync();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewMode, syncedLines.length, linesList.length]);

  const buildAutoSync = (duration: number): SyncedLine[] => {
    if (syncedLines.length > 0) return syncedLines;
    const usableDuration = Math.max(duration - 3, 8);
    const step = usableDuration / Math.max(linesList.length, 1);
    return linesList.map((text, idx) => ({
      text,
      time: 1.5 + idx * step,
      endTime: 1.5 + (idx + 1) * step,
    }));
  };

  const toggleInstantPreview = (mode: "lyric" | "karaoke") => {
    if (!audioUrl || !videoUrl || linesList.length === 0) {
      alert("העלה שיר, סרטון רקע ומילות שיר כדי להפעיל תצוגה מקדימה.");
      return;
    }
    if (previewMode === mode) {
      setPreviewMode(null);
      previewAudioRef.current?.pause();
      previewVideoRef.current?.pause();
      return;
    }
    setPreviewMode(mode);
    setTimeout(() => {
      if (previewAudioRef.current && previewVideoRef.current) {
        previewAudioRef.current.currentTime = 0;
        previewVideoRef.current.currentTime = 0;
        void previewAudioRef.current.play();
        void previewVideoRef.current.play();
      }
    }, 50);
  };
  const generateClip = async (mode: "lyric" | "karaoke") => {
    if (!audioUrl || !videoUrl || linesList.length === 0) {
      alert("אנא העלה שיר מוגמר, סרטון רקע ומילות שיר.");
      return;
    }
    setPreviewMode(null);
    if (outputUrl) {
      URL.revokeObjectURL(outputUrl);
      setOutputUrl(null);
    }
    setRenderingMode(mode);
    setProgress(2);

    try {
      const audioCtx = new AudioContext();
      if (audioCtx.state === "suspended") await audioCtx.resume();

      const hiddenVideo = document.createElement("video");
      hiddenVideo.src = videoUrl;
      hiddenVideo.muted = true;
      hiddenVideo.loop = true;
      hiddenVideo.playsInline = true;

      const hiddenAudio = document.createElement("audio");
      hiddenAudio.src = audioUrl;
      hiddenAudio.crossOrigin = "anonymous";

      await Promise.all([
        hiddenVideo.play(),
        new Promise<void>((resolve) => {
          if (hiddenAudio.readyState >= 1) resolve();
          else hiddenAudio.onloadedmetadata = () => resolve();
        }),
        document.fonts.ready,
      ]);

      const selectedFamily = FONT_OPTIONS[fontStyle].fontFamilyName;
      try {
        await Promise.race([
          document.fonts.load(`54px "${selectedFamily}"`),
          new Promise((r) => setTimeout(r, 800)),
        ]);
      } catch {}

      const fullDuration = hiddenAudio.duration || 30;
      const targetDuration =
        clipDurationLimit === "30s" ? Math.min(30, fullDuration) : fullDuration;
      const timeline = buildAutoSync(targetDuration);

      const canvas = canvasRef.current!;
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d")!;

      const source = audioCtx.createMediaElementSource(hiddenAudio);
      const dest = audioCtx.createMediaStreamDestination();

      if (mode === "karaoke") {
        const splitter = audioCtx.createChannelSplitter(2);
        const merger = audioCtx.createChannelMerger(2);
        const invertGain = audioCtx.createGain();
        invertGain.gain.value = -1;
        source.connect(splitter);
        splitter.connect(merger, 0, 0);
        splitter.connect(invertGain, 1);
        invertGain.connect(merger, 0, 0);
        merger.connect(dest);
      } else {
        source.connect(dest);
      }

      const canvasStream = canvas.captureStream(30);
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);

      const preferredMime =
        ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((m) =>
          MediaRecorder.isTypeSupported(m),
        ) || "";
      const isMp4 = preferredMime.includes("mp4");
      const chunks: BlobPart[] = [];
      const recorder = preferredMime
        ? new MediaRecorder(combinedStream, { mimeType: preferredMime })
        : new MediaRecorder(combinedStream);

      let renderTimer: ReturnType<typeof setInterval> | null = null;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        if (renderTimer) clearInterval(renderTimer);
        const blob = new Blob(chunks, {
          type: isMp4 ? "video/mp4" : "video/webm",
        });
        const url = URL.createObjectURL(blob);
        const ext = isMp4 ? "mp4" : "webm";
        setOutputUrl(url);
        setOutputLabel(
          mode === "karaoke"
            ? `${songTitle || "song"}-karaoke.${ext}`
            : `${songTitle || "song"}-lyric-video.${ext}`,
        );
        setRenderingMode(null);
        setProgress(100);
        hiddenVideo.pause();
        hiddenAudio.pause();
        void audioCtx.close();
      };

      recorder.start();
      await hiddenAudio.play();
      const particles = Array.from({ length: 28 }, (_, i) => ({
        x: ((i * 97) % 100) / 100,
        y: ((i * 53) % 100) / 100,
        r: 2 + (i % 4),
        speed: 0.04 + (i % 5) * 0.015,
      }));

      const drawFrame = () => {
        const t = hiddenAudio.currentTime;
        if (hiddenAudio.ended || hiddenAudio.paused || t >= targetDuration) {
          if (recorder.state !== "inactive") recorder.stop();
          return;
        }
        setProgress(Math.min(99, Math.round((t / targetDuration) * 100)));

        ctx.filter = MOOD_OPTIONS[videoMood].filter;
        ctx.drawImage(hiddenVideo, 0, 0, canvas.width, canvas.height);
        ctx.filter = "none";

        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (videoOverlay === "sparkles") {
          particles.forEach((p, idx) => {
            const px =
              ((p.x + Math.sin(t + idx) * 0.02) * canvas.width) % canvas.width;
            const py = ((((p.y - t * p.speed) % 1) + 1) % 1) * canvas.height;
            const alpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 2.5 + idx));
            ctx.beginPath();
            ctx.arc(px, py, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
            ctx.fill();
          });
        } else if (videoOverlay === "stage_glow") {
          const pulse = 0.14 + 0.1 * Math.sin(t * 3);
          const grad = ctx.createRadialGradient(
            canvas.width / 2,
            canvas.height * 0.2,
            40,
            canvas.width / 2,
            canvas.height * 0.5,
            canvas.width * 0.7,
          );
          const isPurple = Math.floor(t) % 2 === 0;
          grad.addColorStop(
            0,
            isPurple
              ? `rgba(168, 85, 247, ${pulse + 0.12})`
              : `rgba(16, 185, 129, ${pulse + 0.12})`,
          );
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        if (t < 3.5 || t > targetDuration - 3) {
          ctx.fillStyle = "#10b981";
          ctx.font = "bold 26px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            mode === "karaoke" ? "🎤 גרסת קריוקי רשמית" : "🎬 קליפ מילים רשמי",
            canvas.width / 2,
            70,
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 48px sans-serif";
          ctx.fillText(`${artistName} - ${songTitle}`, canvas.width / 2, 130);
          if (credits) {
            ctx.fillStyle = "#d4d4d8";
            ctx.font = "600 22px sans-serif";
            ctx.fillText(credits, canvas.width / 2, 170);
          }
        }

        let activeIdx = -1;
        for (let i = 0; i < timeline.length; i++) {
          if (t >= timeline[i].time) activeIdx = i;
          else break;
        }

        const activeItem = activeIdx >= 0 ? timeline[activeIdx] : null;
        const isLineStillSinging =
          activeItem &&
          (typeof activeItem.endTime !== "number" || t <= activeItem.endTime);

        const currentLine = isLineStillSinging ? activeItem.text : "";
        const nextLine =
          activeIdx >= 0
            ? timeline[activeIdx + 1]?.text || ""
            : timeline[0]?.text || "";

        const yPos =
          textPosition === "top"
            ? 230
            : textPosition === "bottom"
              ? canvas.height - 130
              : canvas.height / 2 + 20;

        ctx.textAlign = "center";
        const weightPrefix =
          fontStyle === "modern"
            ? "900"
            : fontStyle === "classic" || fontStyle === "cinema"
              ? "bold"
              : "600";
        ctx.font = `${weightPrefix} 54px "${FONT_OPTIONS[fontStyle].fontFamilyName}", cursive, sans-serif`;
        ctx.fillStyle =
          mode === "karaoke" && textColor === "#ffffff" ? "#fbbf24" : textColor;

        ctx.lineWidth = 7;
        ctx.strokeStyle =
          textColor === "#09090b"
            ? "rgba(255,255,255,0.9)"
            : "rgba(0,0,0,0.92)";
        ctx.shadowColor = "rgba(0,0,0,0.85)";
        ctx.shadowBlur = 14;

        if (currentLine) {
          ctx.strokeText(currentLine, canvas.width / 2, yPos);
          ctx.fillText(currentLine, canvas.width / 2, yPos);
        }

        if (mode === "karaoke" && currentLine && activeItem) {
          const lineStart = activeItem.time;
          const lineEnd =
            activeItem.endTime ||
            timeline[activeIdx + 1]?.time ||
            targetDuration;
          const ratio = Math.min(
            1,
            Math.max(0, (t - lineStart) / Math.max(0.5, lineEnd - lineStart)),
          );
          const barW = 460;
          ctx.fillStyle = "rgba(255,255,255,0.25)";
          ctx.fillRect(canvas.width / 2 - barW / 2, yPos + 24, barW, 8);
          ctx.fillStyle = "#fbbf24";
          ctx.fillRect(canvas.width / 2 - barW / 2, yPos + 24, barW * ratio, 8);
        }

        if (nextLine && mode === "karaoke") {
          ctx.font = "600 28px sans-serif";
          ctx.fillStyle =
            textColor === "#09090b"
              ? "rgba(0,0,0,0.75)"
              : "rgba(255, 255, 255, 0.72)";
          ctx.strokeStyle =
            textColor === "#09090b"
              ? "rgba(255,255,255,0.75)"
              : "rgba(0,0,0,0.85)";
          ctx.lineWidth = 4;
          ctx.strokeText(nextLine, canvas.width / 2, yPos + 68);
          ctx.fillText(nextLine, canvas.width / 2, yPos + 68);
        }

        ctx.shadowBlur = 0;
      };

      drawFrame();
      renderTimer = setInterval(drawFrame, 33);
    } catch (err) {
      console.error(err);
      setRenderingMode(null);
      alert("אירעה שגיאה בהפקת הקובץ. נסה להשתמש בתצוגה המקדימה החיה למטה.");
    }
  };

  const previewTimeline = buildAutoSync(previewDuration);
  let previewActiveIdx = -1;
  for (let i = 0; i < previewTimeline.length; i++) {
    if (previewTime >= previewTimeline[i].time) previewActiveIdx = i;
    else break;
  }
  const previewActiveItem =
    previewActiveIdx >= 0 ? previewTimeline[previewActiveIdx] : null;
  const isPreviewLineActive =
    previewActiveItem &&
    (typeof previewActiveItem.endTime !== "number" ||
      previewTime <= previewActiveItem.endTime);
  return (
    <section
      dir="rtl"
      className="rounded-3xl border border-purple-500/40 bg-gradient-to-br from-purple-950/30 via-zinc-900 to-zinc-950 p-5 sm:p-6 shadow-2xl space-y-5"
    >
      <div
        aria-hidden="true"
        className="opacity-0 pointer-events-none h-0 overflow-hidden select-none"
      >
        {Object.entries(FONT_OPTIONS).map(([key, opt]) => (
          <span key={key} style={opt.cssStyle}>
            אבגדהוזחטיכלמנסעפצקרשת ABC 123
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <span>מחולל קליפ מילים + קריוקי AI</span>
              <Sparkles className="w-4 h-4 text-amber-400" />
            </h3>
            <p className="text-xs text-zinc-400">
              העלה שיר מוגמר + סרטון רקע + מילים, סנכרן עם AI והפק קליפ רשמי +
              קריוקי
            </p>
          </div>
        </div>
        <FeatureHelpButton featureId="clip_creator" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <span className="block text-zinc-400 mb-1 font-bold">שם האמן</span>
          <input
            type="text"
            value={artistName}
            onChange={(e) => setArtistName(e.target.value)}
            placeholder="שם האמן / ההרכב"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
          />
        </div>
        <div>
          <span className="block text-zinc-400 mb-1 font-bold">שם השיר</span>
          <input
            type="text"
            value={songTitle}
            onChange={(e) => setSongTitle(e.target.value)}
            placeholder="שם הסינגל המוגמר"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
          />
        </div>
        <div>
          <span className="block text-zinc-400 mb-1 font-bold">קרדיטים</span>
          <input
            type="text"
            value={credits}
            onChange={(e) => setCredits(e.target.value)}
            placeholder="מילים ולחן: ... | הפקה: ..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-emerald-500/40 bg-emerald-500/10 p-4 text-center hover:bg-emerald-500/15 transition">
          <Music className="w-5 h-5 text-emerald-400" />
          <span className="font-extrabold text-emerald-300">
            {audioName
              ? `✓ שיר: ${audioName}`
              : "1. בחר קובץ שיר מוגמר (MP3 / WAV)"}
          </span>
          <input
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => handleAudioSelect(e.target.files?.[0])}
          />
        </label>

        <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-purple-500/40 bg-purple-500/10 p-4 text-center hover:bg-purple-500/15 transition">
          <Video className="w-5 h-5 text-purple-400" />
          <span className="font-extrabold text-purple-300">
            {videoName
              ? `✓ וידאו: ${videoName}`
              : "2. בחר סרטון רקע שצילמת (MP4 / MOV)"}
          </span>
          <input
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => handleVideoSelect(e.target.files?.[0])}
          />
        </label>
      </div>
      <div className="space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-zinc-300">
            3. הדבק את מילות השיר (כל שורה בשורה נפרדת):
          </span>
          {audioUrl && linesList.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isAiSyncing}
                onClick={() => void handleAiAutoSync()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {isAiSyncing
                    ? "AI מאזין ומסנכרן..."
                    : syncedLines.length > 0
                      ? "סונכרן ✓ (סנכרן שוב עם AI)"
                      : "סנכרן אוטומטית עם AI ✨"}
                </span>
              </button>
              <button
                type="button"
                onClick={startLiveSync}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-zinc-950 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>סנכרון ידני בלחיצה</span>
              </button>
            </div>
          )}
        </div>

        <textarea
          rows={4}
          value={rawLyrics}
          onChange={(e) => {
            setRawLyrics(e.target.value);
            setSyncedLines([]);
          }}
          placeholder={
            "שורה ראשונה של הבית...\nשורה שנייה של הבית...\nפזמון..."
          }
          className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5 text-sm text-white leading-relaxed"
        />

        {audioUrl && (
          <audio ref={syncAudioRef} src={audioUrl} className="hidden" />
        )}

        {isSyncing && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-center space-y-2">
            <p className="text-xs text-amber-200 font-bold">
              השיר מתנגן! הקש בכל פעם שמתחילה השורה הבאה ({syncIndex + 1}/
              {linesList.length}):
            </p>
            <p className="text-base font-black text-white">
              &quot;{linesList[syncIndex]}&quot;
            </p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={handleTapNextLine}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-black text-zinc-950 cursor-pointer"
              >
                <MousePointerClick className="w-4 h-4" />
                <span>הקש עכשיו לשורה זו! ⏱️</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSyncing(false);
                  syncAudioRef.current?.pause();
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-bold text-zinc-300 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>עצור</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-3 text-xs">
        <span className="block font-extrabold text-zinc-200">
          4. התאמת עיצוב המילים ואווירת הסרטון:
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <span className="block text-zinc-400 mb-1.5 font-bold">
              מיקום המלל במסך
            </span>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: "top", label: "למעלה" },
                { id: "center", label: "מרכז" },
                { id: "bottom", label: "למטה" },
              ].map((pos) => (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => setTextPosition(pos.id as TextPosition)}
                  className={`py-1.5 rounded-lg font-bold cursor-pointer border ${
                    textPosition === pos.id
                      ? "bg-emerald-500 text-zinc-950 border-emerald-400"
                      : "bg-zinc-900 text-zinc-300 border-zinc-800"
                  }`}
                >
                  {pos.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-zinc-400 mb-1.5 font-bold">
              צבע מלל (+ קו מתאר מגן)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.label}
                  onClick={() => setTextColor(c.value)}
                  style={{ backgroundColor: c.value }}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer transition ${
                    textColor === c.value
                      ? "border-emerald-400 scale-110"
                      : "border-zinc-600"
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="block text-zinc-400 mb-1.5 font-bold">
              סגנון גופן
            </span>
            <select
              value={fontStyle}
              onChange={(e) => setFontStyle(e.target.value as FontStyleKey)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-white"
            >
              {Object.entries(FONT_OPTIONS).map(([key, opt]) => (
                <option key={key} value={key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800/80">
          <div>
            <span className="block text-zinc-400 mb-1.5 font-bold">
              אווירת צבע לווידאו
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
              {(
                Object.entries(MOOD_OPTIONS) as [
                  VideoMoodKey,
                  { label: string },
                ][]
              ).map(([key, opt]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setVideoMood(key)}
                  className={`py-1.5 px-2 rounded-lg font-bold cursor-pointer border text-[11px] ${
                    videoMood === key
                      ? "bg-purple-600 text-white border-purple-400"
                      : "bg-zinc-900 text-zinc-300 border-zinc-800"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-zinc-400 mb-1.5 font-bold">
              אפקטי תאורה ושכבה
            </span>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: "none", label: "ללא" },
                { id: "sparkles", label: "נצנצים ✨" },
                { id: "stage_glow", label: "זוהר במה 🪩" },
              ].map((ov) => (
                <button
                  key={ov.id}
                  type="button"
                  onClick={() => setVideoOverlay(ov.id as VideoOverlayKey)}
                  className={`py-1.5 px-2 rounded-lg font-bold cursor-pointer border text-[11px] ${
                    videoOverlay === ov.id
                      ? "bg-amber-500 text-zinc-950 border-amber-400"
                      : "bg-zinc-900 text-zinc-300 border-zinc-800"
                  }`}
                >
                  {ov.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="rounded-2xl border border-emerald-500/30 bg-zinc-950/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-400">
            <Eye className="w-4 h-4" />
            <span>תצוגה מקדימה חיה וסנכרון מילים (0 שניות המתנה):</span>
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => toggleInstantPreview("lyric")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                previewMode === "lyric"
                  ? "bg-emerald-500 text-zinc-950"
                  : "bg-zinc-800 text-white hover:bg-zinc-700"
              }`}
            >
              {previewMode === "lyric" ? "עצור תצוגה" : "הצג קליפ מילים ▶️"}
            </button>
            <button
              type="button"
              onClick={() => toggleInstantPreview("karaoke")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                previewMode === "karaoke"
                  ? "bg-amber-400 text-zinc-950"
                  : "bg-zinc-800 text-amber-300 hover:bg-zinc-700"
              }`}
            >
              {previewMode === "karaoke" ? "עצור קריוקי" : "הצג קריוקי 🎤"}
            </button>
          </div>
        </div>

        {!previewMode && (
          <p className="text-[11px] text-zinc-400">
            העלה שיר, סרטון רקע ומילות שיר למעלה, סנכרן עם AI או לחץ על אחד
            הכפתורים כדי לצפות בקליפ חי!
          </p>
        )}

        {previewMode && audioUrl && videoUrl && (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl border border-zinc-800 aspect-video bg-black flex items-center justify-center">
              <video
                ref={previewVideoRef}
                src={videoUrl}
                muted
                loop
                playsInline
                style={{ filter: MOOD_OPTIONS[videoMood].filter }}
                className="w-full h-full object-cover opacity-70 transition-all"
              />
              {videoOverlay === "sparkles" && (
                <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_30%_30%,rgba(253,224,71,0.22),transparent_40%),radial-gradient(circle_at_75%_65%,rgba(253,224,71,0.2),transparent_35%)] animate-pulse" />
              )}
              {videoOverlay === "stage_glow" && (
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-purple-600/25 via-transparent to-emerald-500/25 animate-pulse" />
              )}
              <audio
                ref={previewAudioRef}
                src={audioUrl}
                onLoadedMetadata={(e) =>
                  setPreviewDuration(e.currentTarget.duration || 30)
                }
                onTimeUpdate={(e) =>
                  setPreviewTime(e.currentTarget.currentTime)
                }
                onEnded={() => setPreviewMode(null)}
              />
              <div
                className={`absolute inset-0 flex flex-col items-center p-5 text-center pointer-events-none ${
                  textPosition === "top"
                    ? "justify-start pt-6"
                    : textPosition === "bottom"
                      ? "justify-end pb-6"
                      : "justify-center"
                }`}
              >
                <span className="text-[11px] font-bold text-emerald-400 mb-1">
                  {previewMode === "karaoke"
                    ? "🎤 מצב קריוקי פעיל"
                    : "🎬 קליפ מילים רשמי"}
                </span>
                <p
                  style={{
                    ...FONT_OPTIONS[fontStyle].cssStyle,
                    color:
                      previewMode === "karaoke" && textColor === "#ffffff"
                        ? "#fbbf24"
                        : textColor,
                    textShadow:
                      textColor === "#09090b"
                        ? "0 0 8px rgba(255,255,255,0.95), 0 0 16px rgba(255,255,255,0.9)"
                        : "0 2px 10px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,1)",
                  }}
                  className="text-xl sm:text-3xl min-h-[2.25rem]"
                >
                  {isPreviewLineActive ? previewActiveItem?.text || "" : ""}
                </p>
                {previewMode === "karaoke" &&
                  previewTimeline[Math.max(0, previewActiveIdx) + 1]?.text && (
                    <p className="text-xs sm:text-sm text-white/75 mt-1.5 drop-shadow">
                      {previewTimeline[Math.max(0, previewActiveIdx) + 1]?.text}
                    </p>
                  )}
              </div>
            </div>

            {syncedLines.length < linesList.length ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
                <span className="text-xs text-amber-200 font-bold">
                  שורה הבאה לסנכרון ({syncedLines.length + 1}/{linesList.length}
                  ): &quot;{linesList[syncedLines.length]}&quot;
                </span>
                <button
                  type="button"
                  onClick={handlePreviewTapSync}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-black text-zinc-950 cursor-pointer"
                >
                  <MousePointerClick className="w-4 h-4" />
                  <span>הקש (או Space) כשהשורה מתחילה ⏱️</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300 font-bold">
                <span>✓ כל השורות מסונכרנות מדויק לקצב השיר!</span>
                <button
                  type="button"
                  onClick={() => setSyncedLines([])}
                  className="underline text-zinc-300 hover:text-white cursor-pointer"
                >
                  אפס סנכרון
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3 text-xs">
        <span className="font-bold text-zinc-300">
          משך הקליפ לייצוא והורדה:
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setClipDurationLimit("full")}
            className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
              clipDurationLimit === "full"
                ? "bg-emerald-500 text-zinc-950"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            השיר המלא 🎬
          </button>
          <button
            type="button"
            onClick={() => setClipDurationLimit("30s")}
            className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
              clipDurationLimit === "30s"
                ? "bg-emerald-500 text-zinc-950"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            רילס / טיקטוק מהיר (30 שנ׳) ⚡
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          disabled={renderingMode !== null}
          onClick={() => void generateClip("lyric")}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 px-5 py-3.5 text-sm font-black text-zinc-950 shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-50"
        >
          {renderingMode === "lyric" ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Film className="w-4 h-4" />
          )}
          <span>
            {renderingMode === "lyric"
              ? `מפיק קליפ מילים... (${progress}%)`
              : "הפק והורד קליפ מילים 🎬"}
          </span>
        </button>

        <button
          type="button"
          disabled={renderingMode !== null}
          onClick={() => void generateClip("karaoke")}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-purple-600 to-pink-600 hover:opacity-95 px-5 py-3.5 text-sm font-black text-white shadow-lg shadow-purple-500/20 transition cursor-pointer disabled:opacity-50"
        >
          {renderingMode === "karaoke" ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <MicOff className="w-4 h-4" />
          )}
          <span>
            {renderingMode === "karaoke"
              ? `מפיק קליפ קריוקי... (${progress}%)`
              : "הפק והורד קליפ קריוקי 🎤"}
          </span>
        </button>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {outputUrl && (
        <div className="rounded-2xl border border-emerald-500/40 bg-zinc-950 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-400 font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>הקליפ מוכן להורדה ושיתוף!</span>
            </div>
            <a
              href={outputUrl}
              download={outputLabel}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-black text-zinc-950 transition"
            >
              <Download className="w-4 h-4" />
              <span>הורד קליפ למחשב/נייד</span>
            </a>
          </div>
          <video
            controls
            src={outputUrl}
            className="w-full rounded-xl border border-zinc-800 max-h-80"
          />
        </div>
      )}
    </section>
  );
}
