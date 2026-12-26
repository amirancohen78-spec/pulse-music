"use client";

import React, { useState } from "react";
import { Quote, Download, Share2, Sparkles, Check } from "lucide-react";

export interface LyricsStoryCardProps {
  artistName: string;
  trackTitle: string;
  lyrics: string;
  onTrackEvent?: (eventName: string, metadata?: Record<string, string>) => void;
}

const THEMES = [
  {
    id: "emerald",
    name: "אמרלד",
    bgClass: "from-emerald-900 via-zinc-950 to-black border-emerald-500/40",
    colors: ["#064e3b", "#09090b", "#000000"],
    accent: "#34d399",
    text: "#ffffff",
  },
  {
    id: "purple",
    name: "סגול ניאון",
    bgClass: "from-purple-900 via-indigo-950 to-black border-purple-500/40",
    colors: ["#581c87", "#1e1b4b", "#000000"],
    accent: "#c084fc",
    text: "#ffffff",
  },
  {
    id: "gold",
    name: "זהב יוקרתי",
    bgClass: "from-amber-900/80 via-zinc-950 to-black border-amber-500/40",
    colors: ["#78350f", "#09090b", "#000000"],
    accent: "#fbbf24",
    text: "#ffffff",
  },
  {
    id: "light",
    name: "בהיר נקי",
    bgClass: "from-zinc-100 via-white to-zinc-200 border-zinc-300",
    colors: ["#f4f4f5", "#ffffff", "#e4e4e7"],
    accent: "#059669",
    text: "#18181b",
  },
];

export const LyricsStoryCard: React.FC<LyricsStoryCardProps> = ({
  artistName,
  trackTitle,
  lyrics,
  onTrackEvent,
}) => {
  const lines = lyrics
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const [selectedIndices, setSelectedIndices] = useState<number[]>(
    lines.length >= 2 ? [0, 1] : [0],
  );
  const [selectedTheme, setSelectedTheme] = useState(THEMES[0]);
  const [generating, setGenerating] = useState(false);

  const toggleLine = (idx: number) => {
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) {
        return prev.length > 1 ? prev.filter((i) => i !== idx) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), idx].sort((a, b) => a - b);
      }
      return [...prev, idx].sort((a, b) => a - b);
    });
  };

  const selectedLines = selectedIndices.map((i) => lines[i]).filter(Boolean);

  const buildStoryBlob = async (): Promise<Blob | null> => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, selectedTheme.colors[0]);
    grad.addColorStop(0.5, selectedTheme.colors[1]);
    grad.addColorStop(1, selectedTheme.colors[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    ctx.strokeStyle = selectedTheme.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(80, 260, 920, 1340);

    ctx.fillStyle = selectedTheme.accent;
    ctx.font = "bold 140px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("״", 930, 420);

    ctx.fillStyle = selectedTheme.text;
    ctx.font = "bold 62px sans-serif";
    ctx.textAlign = "right";
    ctx.direction = "rtl";

    let currentY = 580;
    selectedLines.forEach((line) => {
      const words = line.split(" ");
      let currentLine = "";
      words.forEach((word) => {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width > 780) {
          ctx.fillText(currentLine, 920, currentY);
          currentY += 90;
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      });
      if (currentLine) {
        ctx.fillText(currentLine, 920, currentY);
        currentY += 110;
      }
    });

    ctx.fillStyle = selectedTheme.accent;
    ctx.fillRect(720, 1340, 200, 6);

    ctx.fillStyle = selectedTheme.text;
    ctx.font = "bold 48px sans-serif";
    ctx.fillText(trackTitle, 920, 1430);

    ctx.fillStyle = selectedTheme.accent;
    ctx.font = "600 38px sans-serif";
    ctx.fillText(artistName, 920, 1495);

    ctx.fillStyle = "rgba(161, 161, 170, 0.7)";
    ctx.font = "500 28px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PULSE MUSIC • LYRICS CARD", 540, 1760);

    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  };
  const handleDownloadStory = async () => {
    setGenerating(true);
    try {
      const blob = await buildStoryBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${artistName}-${trackTitle}-story.png`;
      a.click();
      URL.revokeObjectURL(url);
      onTrackEvent?.("lyrics_story_download", {
        trackTitle,
        theme: selectedTheme.id,
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleNativeShare = async () => {
    const shareText = `"${selectedLines.join(" / ")}"\nמתוך השיר "${trackTitle}" של ${artistName} 🎶\n${typeof window !== "undefined" ? window.location.href : ""}`;

    // במחשב: פותח מיד את וואטסאפ לפני כל פעולת await כדי למנוע חסימת פופ-אפ בדפדפן
    const isMobile =
      typeof navigator !== "undefined" &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (!isMobile) {
      const waUrl = new URL("https://whatsapp.com");
      waUrl.searchParams.set("text", shareText);
      window.open(waUrl.toString(), "_blank", "noopener,noreferrer");
      await handleDownloadStory();
      onTrackEvent?.("lyrics_story_whatsapp_desktop", { trackTitle });
      return;
    }

    // בנייד: משתף את תמונת הסטורי + הטקסט דרך תפריט השיתוף המובנה
    setGenerating(true);
    try {
      const blob = await buildStoryBlob();
      if (blob) {
        const file = new File([blob], `${trackTitle}-story.png`, {
          type: "image/png",
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `${trackTitle} - ${artistName}`,
            text: shareText,
          });
          onTrackEvent?.("lyrics_story_share", { trackTitle });
          return;
        }
      }
      await handleDownloadStory();
    } catch {
      // המשתמש ביטל
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-2xl mx-auto bg-zinc-900 text-white rounded-3xl border border-zinc-800 shadow-2xl p-6 space-y-6 text-right"
    >
      <div className="border-b border-zinc-800 pb-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-pink-500/15 text-pink-300 border border-pink-500/30 mb-2">
          <Quote className="w-3.5 h-3.5" />
          <span>מילות השיר • מחולל סטורי</span>
        </span>
        <h2 className="text-2xl font-extrabold tracking-tight">{trackTitle}</h2>
        <p className="text-xs text-zinc-400 mt-1">
          לחצו על עד 4 שורות שאהבתם כדי לעצב כרטיס ציטוט לסטורי
        </p>
      </div>

      <div className="max-h-60 overflow-y-auto space-y-1.5 bg-zinc-950/70 p-4 rounded-2xl border border-zinc-800/80">
        {lines.map((line, idx) => {
          const isSelected = selectedIndices.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggleLine(idx)}
              className={`w-full text-right px-3.5 py-2 rounded-xl text-sm transition flex items-center justify-between gap-2 cursor-pointer ${
                isSelected
                  ? "bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40"
                  : "text-zinc-300 hover:bg-zinc-900"
              }`}
            >
              <span>{line}</span>
              {isSelected && (
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-zinc-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>תצוגה מקדימה לסטורי:</span>
          </span>

          <div className="flex items-center gap-1.5">
            {THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => setSelectedTheme(theme)}
                title={theme.name}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                  selectedTheme.id === theme.id
                    ? "border-white scale-105 bg-zinc-800 text-white"
                    : "border-zinc-700 bg-zinc-950 text-zinc-400"
                }`}
              >
                {theme.name}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`p-6 rounded-2xl bg-gradient-to-br border shadow-xl transition-all ${
            selectedTheme.bgClass
          } ${selectedTheme.id === "light" ? "text-zinc-900" : "text-white"}`}
        >
          <Quote
            className={`w-7 h-7 mb-3 ${
              selectedTheme.id === "light"
                ? "text-emerald-600"
                : "text-emerald-400"
            }`}
          />
          <div className="space-y-1.5 text-lg font-extrabold leading-snug mb-5">
            {selectedLines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
          <div className="border-t border-current/15 pt-3 flex items-center justify-between text-xs">
            <span className="font-bold">{trackTitle}</span>
            <span className="opacity-75">{artistName}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          disabled={generating}
          onClick={handleDownloadStory}
          className="py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-2 transition shadow-md cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>
            {generating ? "מייצר תמונה..." : "הורד תמונה לסטורי (PNG)"}
          </span>
        </button>

        <button
          type="button"
          disabled={generating}
          onClick={handleNativeShare}
          className="py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition border border-zinc-700 cursor-pointer disabled:opacity-50"
        >
          <Share2 className="w-4 h-4 text-emerald-400" />
          <span>שתף ישירות לסטורי / וואטסאפ</span>
        </button>
      </div>
    </div>
  );
};
