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
} from "lucide-react";
import { FeatureHelpButton } from "./SmartFeatureAssistant";

interface SyncedLine {
  text: string;
  time: number;
}

export default function AiLyricKaraokeStudio({
  defaultArtistName = "",
}: {
  defaultArtistName?: string;
}) {
  const [songTitle, setSongTitle] = useState("");
  const [artistName, setArtistName] = useState(defaultArtistName);
  const [credits, setCredits] = useState("");
  const [rawLyrics, setRawLyrics] = useState("");

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [audioName, setAudioName] = useState("");
  const [videoName, setVideoName] = useState("");

  const [syncedLines, setSyncedLines] = useState<SyncedLine[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncIndex, setSyncIndex] = useState(0);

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

  const handleAudioSelect = (file?: File) => {
    if (!file) return;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(URL.createObjectURL(file));
    setAudioName(file.name);
    if (!songTitle) {
      setSongTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleVideoSelect = (file?: File) => {
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(URL.createObjectURL(file));
    setVideoName(file.name);
  };

  const startLiveSync = () => {
    if (!audioUrl || linesList.length === 0) {
      alert("אנא העלה קובץ שיר והזן את מילות השיר לפני הסנכרון.");
      return;
    }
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
    const currentTime = syncAudioRef.current.currentTime;
    const lineText = linesList[syncIndex];
    if (!lineText) return;

    setSyncedLines((prev) => [...prev, { text: lineText, time: currentTime }]);

    if (syncIndex + 1 >= linesList.length) {
      setIsSyncing(false);
      syncAudioRef.current.pause();
    } else {
      setSyncIndex((prev) => prev + 1);
    }
  };

  const buildAutoSync = (duration: number): SyncedLine[] => {
    if (syncedLines.length === linesList.length) return syncedLines;
    const usableDuration = Math.max(duration - 4, 10);
    const step = usableDuration / Math.max(linesList.length, 1);
    return linesList.map((text, idx) => ({
      text,
      time: 2 + idx * step,
    }));
  };
  const generateClip = async (mode: "lyric" | "karaoke") => {
    if (!audioUrl || !videoUrl || linesList.length === 0) {
      alert("אנא העלה שיר מוגמר, סרטון רקע ומילות שיר.");
      return;
    }

    if (outputUrl) {
      URL.revokeObjectURL(outputUrl);
      setOutputUrl(null);
    }

    setRenderingMode(mode);
    setProgress(5);

    try {
      const hiddenVideo = document.createElement("video");
      hiddenVideo.src = videoUrl;
      hiddenVideo.muted = true;
      hiddenVideo.loop = true;
      hiddenVideo.playsInline = true;
      await hiddenVideo.play();

      const hiddenAudio = document.createElement("audio");
      hiddenAudio.src = audioUrl;
      hiddenAudio.crossOrigin = "anonymous";

      await new Promise<void>((resolve) => {
        if (hiddenAudio.readyState >= 1) resolve();
        else hiddenAudio.onloadedmetadata = () => resolve();
      });

      const duration = hiddenAudio.duration || 30;
      const timeline = buildAutoSync(duration);

      const canvas = canvasRef.current!;
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d")!;

      const audioCtx = new AudioContext();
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

      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(combinedStream, {
        mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
          ? "video/webm;codecs=vp9,opus"
          : "video/webm",
      });

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        setOutputUrl(url);
        setOutputLabel(
          mode === "karaoke"
            ? `${songTitle || "song"}-karaoke.webm`
            : `${songTitle || "song"}-lyric-video.webm`,
        );
        setRenderingMode(null);
        setProgress(100);
        hiddenVideo.pause();
        void audioCtx.close();
      };

      recorder.start();
      await hiddenAudio.play();

      const drawFrame = () => {
        if (hiddenAudio.ended || hiddenAudio.paused) {
          if (recorder.state !== "inactive") recorder.stop();
          return;
        }

        const t = hiddenAudio.currentTime;
        setProgress(Math.min(99, Math.round((t / duration) * 100)));

        ctx.drawImage(hiddenVideo, 0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (t < 4 || t > duration - 4) {
          ctx.fillStyle = "#10b981";
          ctx.font = "bold 26px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            mode === "karaoke" ? "🎤 גרסת קריוקי רשמית" : "🎬 קליפ מילים רשמי",
            canvas.width / 2,
            110,
          );

          ctx.fillStyle = "#ffffff";
          ctx.font = "900 54px sans-serif";
          ctx.fillText(`${artistName} - ${songTitle}`, canvas.width / 2, 180);

          if (credits) {
            ctx.fillStyle = "#d4d4d8";
            ctx.font = "600 24px sans-serif";
            ctx.fillText(credits, canvas.width / 2, 230);
          }
        }

        let activeIdx = 0;
        for (let i = 0; i < timeline.length; i++) {
          if (t >= timeline[i].time) activeIdx = i;
          else break;
        }

        const currentLine = timeline[activeIdx]?.text || "";
        const nextLine = timeline[activeIdx + 1]?.text || "";

        ctx.textAlign = "center";
        ctx.font = "900 52px sans-serif";
        ctx.fillStyle = mode === "karaoke" ? "#fbbf24" : "#ffffff";
        ctx.shadowColor = "rgba(0,0,0,0.9)";
        ctx.shadowBlur = 16;
        ctx.fillText(currentLine, canvas.width / 2, canvas.height / 2 + 20);

        if (mode === "karaoke" && currentLine) {
          const lineStart = timeline[activeIdx]?.time || 0;
          const lineEnd = timeline[activeIdx + 1]?.time || duration;
          const ratio = Math.min(
            1,
            Math.max(0, (t - lineStart) / Math.max(0.5, lineEnd - lineStart)),
          );
          const barW = 460;
          ctx.fillStyle = "rgba(255,255,255,0.2)";
          ctx.fillRect(
            canvas.width / 2 - barW / 2,
            canvas.height / 2 + 45,
            barW,
            8,
          );
          ctx.fillStyle = "#fbbf24";
          ctx.fillRect(
            canvas.width / 2 - barW / 2,
            canvas.height / 2 + 45,
            barW * ratio,
            8,
          );
        }

        if (nextLine) {
          ctx.font = "600 30px sans-serif";
          ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
          ctx.fillText(nextLine, canvas.width / 2, canvas.height / 2 + 105);
        }

        ctx.shadowBlur = 0;
        requestAnimationFrame(drawFrame);
      };

      requestAnimationFrame(drawFrame);
    } catch (err) {
      console.error(err);
      setRenderingMode(null);
      alert("אירעה שגיאה ביצירת הקליפ. ודא שהדפדפן תומך בהקלטת מדיה.");
    }
  };
  return (
    <section
      dir="rtl"
      className="rounded-3xl border border-purple-500/40 bg-gradient-to-br from-purple-950/30 via-zinc-900 to-zinc-950 p-5 sm:p-6 shadow-2xl space-y-5"
    >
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
              העלה שיר מוגמר + סרטון רקע + מילים, וקבל קליפ רשמי + גרסת קריוקי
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
          <span className="block text-zinc-400 mb-1 font-bold">
            קרדיטים (פתיח וסיום)
          </span>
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
            <button
              type="button"
              onClick={startLiveSync}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-zinc-950 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>
                {syncedLines.length === linesList.length
                  ? "סונכרן בהצלחה ✓ (סנכרן שוב)"
                  : "סנכרן שורות לפי הקצב (אופציונלי)"}
              </span>
            </button>
          )}
        </div>

        <textarea
          rows={5}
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
              השיר מתנגן! לחץ על הכפתור בכל פעם שמתחילה השורה הבאה (
              {syncIndex + 1} מתוך {linesList.length}):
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
              : "1. צור קליפ מילים רשמי 🎬"}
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
              : "2. צור קליפ קריוקי למעריצים 🎤"}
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
