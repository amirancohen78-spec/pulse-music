"use client";

import React, { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Video,
  Download,
  Play,
  Square,
  Sparkles,
  Music,
  Loader2,
} from "lucide-react";

interface TrackOption {
  id: string;
  title: string;
  audio_url: string;
  cover_url?: string | null;
  lyrics?: string | null;
}

interface TeaserVideoGeneratorProps {
  artistId: string;
  artistName: string;
  defaultCoverUrl?: string | null;
}

export const TeaserVideoGenerator: React.FC<TeaserVideoGeneratorProps> = ({
  artistId,
  artistName,
  defaultCoverUrl,
}) => {
  const [tracks, setTracks] = useState<TrackOption[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>("");
  const [lyricLine, setLyricLine] = useState<string>("");
  const [startSec, setStartSec] = useState<number>(0);
  const [accentColor, setAccentColor] = useState<string>("#10b981");

  const [isRecording, setIsRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [statusText, setStatusText] = useState<string>("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stopFlagRef = useRef<boolean>(false);

  useEffect(() => {
    let active = true;
    supabase
      .from("artist_tracks")
      .select("id, title, audio_url, cover_url, lyrics")
      .eq("artist_id", artistId)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (!active) return;
        const list = (data as TrackOption[]) || [];
        setTracks(list);
        if (list.length > 0) {
          setSelectedTrackId(list[0].id);
          const firstLine = (list[0].lyrics || "")
            .split("\n")
            .map((l) => l.trim())
            .find((l) => l.length > 3);
          if (firstLine) setLyricLine(firstLine);
        }
      });

    return () => {
      active = false;
    };
  }, [artistId]);

  const selectedTrack = tracks.find((t) => t.id === selectedTrackId) || null;

  const handleTrackChange = (id: string) => {
    setSelectedTrackId(id);
    setVideoUrl(null);
    const found = tracks.find((t) => t.id === id);
    if (found?.lyrics) {
      const firstLine = found.lyrics
        .split("\n")
        .map((l) => l.trim())
        .find((l) => l.length > 3);
      if (firstLine) setLyricLine(firstLine);
    }
  };
  const handleGenerateTeaser = async () => {
    if (!selectedTrack || !canvasRef.current || isRecording) return;

    setIsRecording(true);
    setVideoUrl(null);
    setProgress(0);
    stopFlagRef.current = false;
    setStatusText("טוען שמע ועטיפה ליצירת הווידאו...");

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setIsRecording(false);
      return;
    }

    const width = 540;
    const height = 960;
    canvas.width = width;
    canvas.height = height;

    // טעינת תמונת עטיפה
    const coverSrc =
      selectedTrack.cover_url || defaultCoverUrl || "https://unsplash.com";

    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = coverSrc;
    });

    // הכנת אלמנט השמע והקלטת זרם
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.src = selectedTrack.audio_url;

    await new Promise<void>((resolve, reject) => {
      audio.onloadedmetadata = () => resolve();
      audio.onerror = () => reject(new Error("לא ניתן לטעון את קובץ השמע"));
    }).catch((err) => {
      alert(err.message);
      setIsRecording(false);
      return;
    });

    const safeStart = Math.min(
      Math.max(0, startSec),
      Math.max(0, (audio.duration || 15) - 5),
    );
    audio.currentTime = safeStart;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const audioCtx = new AudioCtx();
    const sourceNode = audioCtx.createMediaElementSource(audio);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    const dest = audioCtx.createMediaStreamDestination();

    sourceNode.connect(analyser);
    analyser.connect(dest);
    analyser.connect(audioCtx.destination);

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
      setVideoUrl(url);
      setIsRecording(false);
      setStatusText("סרטון הטיזר מוכן להורדה ושיתוף!");
      audio.pause();
      audioCtx.close().catch(() => {});
    };

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    const durationMs = 15000; // 15 שניות לרילס / טיקטוק
    const startTime = performance.now();

    recorder.start();
    await audio.play();
    setStatusText("מקליט סרטון אנכי 9:16 (15 שניות)...");

    const drawFrame = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);

      if (elapsed >= durationMs || stopFlagRef.current || audio.ended) {
        if (recorder.state !== "inactive") recorder.stop();
        return;
      }

      analyser.getByteFrequencyData(dataArray);

      // רקע גרדיאנט כהה
      const grad = ctx.createRadialGradient(
        width / 2,
        height * 0.35,
        40,
        width / 2,
        height / 2,
        height * 0.7,
      );
      grad.addColorStop(0, accentColor + "55");
      grad.addColorStop(1, "#09090b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // תגית עליונה
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.beginPath();
      ctx.roundRect(width / 2 - 115, 65, 230, 38, 19);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("NEW RELEASE • PULSE MUSIC", width / 2, 90);

      // עטיפה עגולה פועמת לפי הבאס
      const bass = dataArray[2] || 0;
      const pulseScale = 1 + (bass / 255) * 0.08;
      const imgSize = 260 * pulseScale;

      ctx.save();
      ctx.beginPath();
      ctx.arc(width / 2, 310, imgSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(
          img,
          width / 2 - imgSize / 2,
          310 - imgSize / 2,
          imgSize,
          imgSize,
        );
      } else {
        ctx.fillStyle = "#18181b";
        ctx.fillRect(
          width / 2 - imgSize / 2,
          310 - imgSize / 2,
          imgSize,
          imgSize,
        );
      }
      ctx.restore();

      // מסגרת זוהרת סביב העטיפה
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(width / 2, 310, imgSize / 2 + 4, 0, Math.PI * 2);
      ctx.stroke();

      // שם השיר ושם האמן
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 32px sans-serif";
      ctx.fillText(selectedTrack.title, width / 2, 515);

      ctx.fillStyle = accentColor;
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(artistName, width / 2, 552);

      // שורת מילים מודגשת
      if (lyricLine.trim()) {
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.beginPath();
        ctx.roundRect(45, 595, width - 90, 84, 20);
        ctx.fill();

        ctx.fillStyle = "#f4f4f5";
        ctx.font = "bold 20px sans-serif";
        ctx.fillText(`"${lyricLine.trim().slice(0, 38)}"`, width / 2, 644);
      }

      // 24 עמודות גלי קול קופצות
      const barCount = 24;
      const barWidth = 10;
      const gap = 6;
      const totalW = barCount * (barWidth + gap);
      const startX = (width - totalW) / 2;

      for (let i = 0; i < barCount; i++) {
        const val = dataArray[i % dataArray.length] || 20;
        const barH = Math.max(14, (val / 255) * 110);
        ctx.fillStyle = i % 2 === 0 ? accentColor : "#ffffff";
        ctx.beginPath();
        ctx.roundRect(
          startX + i * (barWidth + gap),
          820 - barH / 2,
          barWidth,
          barH,
          6,
        );
        ctx.fill();
      }

      requestAnimationFrame(drawFrame);
    };

    requestAnimationFrame(drawFrame);
  };
  return (
    <div
      dir="rtl"
      className="p-5 rounded-3xl bg-zinc-900 border border-purple-500/30 space-y-5 text-right"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 mb-1.5">
            <Video className="w-3.5 h-3.5" />
            <span>TikTok • Facebook • Instagram • Shorts</span>
          </span>
          <h3 className="text-lg font-extrabold text-white">
            מחולל סרטוני טיזר אוטומטיים (9:16) לכל הרשתות החברתיות
          </h3>
          <p className="text-xs text-zinc-400">
            בחרו שיר מהגלריה, שורת מילים מנצחת וצבע — והמערכת תייצר סרטון מוכן
            להורדה והעלאה לפייסבוק, אינסטגרם, טיקטוק ויוטיוב שורטס.
          </p>
        </div>
      </div>

      {tracks.length === 0 ? (
        <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800 text-center text-xs text-zinc-400">
          העלו קודם שיר גמור אחד לפחות דרך &quot;עמוד אמן, הופעות ומדיות&quot;
          כדי ליצור ממנו סרטון טיזר.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* הגדרות הטיזר */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                בחר שיר מהגלריה
              </label>
              <select
                value={selectedTrackId}
                onChange={(e) => handleTrackChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                שורת מילים מנצחת להצגה בווידאו
              </label>
              <input
                type="text"
                maxLength={45}
                value={lyricLine}
                onChange={(e) => setLyricLine(e.target.value)}
                placeholder="הדבק כאן שורה חזקה מהפזמון..."
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  שניית התחלה בשיר (15 שנ׳)
                </label>
                <input
                  type="number"
                  min={0}
                  max={240}
                  value={startSec}
                  onChange={(e) => setStartSec(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  צבע גלי הקול והמסגרת
                </label>
                <div className="flex items-center gap-2 pt-1">
                  {["#10b981", "#a855f7", "#ec4899", "#f59e0b", "#38bdf8"].map(
                    (c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAccentColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-7 h-7 rounded-full cursor-pointer border-2 ${
                          accentColor === c
                            ? "border-white scale-110"
                            : "border-transparent"
                        }`}
                      />
                    ),
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={handleGenerateTeaser}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs shadow-lg cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>צור סרטון טיזר (15 שניות)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    stopFlagRef.current = true;
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500 text-white font-bold text-xs cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>עצור הקלטה ({progress}%)</span>
                </button>
              )}

              {videoUrl && (
                <a
                  href={videoUrl}
                  download={`${selectedTrack?.title || "teaser"}_9x16.webm`}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs"
                >
                  <Download className="w-4 h-4" />
                  <span>הורד סרטון מוכן</span>
                </a>
              )}

              {videoUrl && selectedTrack && (
                <button
                  type="button"
                  onClick={() => {
                    const trackPageUrl =
                      window.location.origin +
                      "/" +
                      encodeURIComponent(artistName.toLowerCase()) +
                      "/track/" +
                      selectedTrack.id;
                    const fbShareUrl =
                      "https://facebook.com" + encodeURIComponent(trackPageUrl);
                    window.open(fbShareUrl, "_blank");
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold text-xs cursor-pointer"
                >
                  <span>שתף בפייסבוק</span>
                </button>
              )}
            </div>

            {statusText && (
              <p className="text-xs text-emerald-300 font-semibold flex items-center gap-1.5">
                {isRecording && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>{statusText}</span>
              </p>
            )}
          </div>
          {/* תצוגה מקדימה של הקנבס / הווידאו שנוצר */}
          <div className="flex flex-col items-center justify-center bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
            {videoUrl ? (
              <video
                src={videoUrl}
                controls
                loop
                className="w-52 aspect-[9/16] rounded-2xl border border-zinc-700 shadow-2xl"
              />
            ) : (
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  className={`w-52 aspect-[9/16] rounded-2xl border border-zinc-800 bg-zinc-900 ${
                    isRecording ? "block" : "hidden"
                  }`}
                />
                {!isRecording && (
                  <div className="w-52 aspect-[9/16] rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/60 flex flex-col items-center justify-center p-4 text-center gap-2">
                    <Music className="w-8 h-8 text-purple-400" />
                    <span className="text-xs font-bold text-zinc-300">
                      תצוגת טיזר אנכי 9:16
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      לחץ על &quot;צור סרטון טיזר&quot; לצפייה והורדה
                    </span>
                  </div>
                )}
              </div>
            )}
            {videoUrl && <canvas ref={canvasRef} className="hidden" />}
          </div>
        </div>
      )}
    </div>
  );
};
