"use client";

import React, { useState, useEffect } from "react";
import { Download, Smartphone, Share, PlusSquare, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface AppInstallPromptProps {
  accentHex?: string;
}

export const AppInstallPrompt: React.FC<AppInstallPromptProps> = ({
  accentHex = "#10b981",
}) => {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const [isIOS] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
  });

  const [isStandalone] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true
    );
  });

  const [dismissed, setDismissed] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (isStandalone || dismissed || (!deferredPrompt && !isIOS)) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
    } else if (isIOS) {
      setShowIOSGuide((prev) => !prev);
    }
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-2xl mx-auto bg-zinc-900/95 backdrop-blur-md text-white rounded-3xl border border-zinc-800 shadow-2xl p-4 sm:p-5 text-right relative"
    >
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="סגור"
        className="absolute top-3.5 left-3.5 p-1.5 rounded-full text-zinc-500 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pl-6">
        <div className="flex items-center gap-3.5">
          <div
            style={{
              backgroundColor: `${accentHex}20`,
              borderColor: `${accentHex}45`,
            }}
            className="w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0"
          >
            <Smartphone className="w-6 h-6" style={{ color: accentHex }} />
          </div>

          <div className="space-y-0.5">
            <h4 className="text-sm font-extrabold text-white">
              התקן את Pulse Music בנייד
            </h4>
            <p className="text-xs text-zinc-400">
              גישה מהירה מהמסך הראשי לעדכונים, שירים חדשים והופעות
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleInstallClick}
          style={{ backgroundColor: accentHex }}
          className="px-4 py-2.5 rounded-xl text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 transition hover:opacity-90 shadow-md cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{isIOS ? "איך מתקינים באייפון?" : "התקן אפליקציה"}</span>
        </button>
      </div>

      {isIOS && showIOSGuide && (
        <div className="mt-4 pt-3 border-t border-zinc-800 text-xs text-zinc-300 space-y-2 bg-zinc-950/70 p-3.5 rounded-2xl">
          <p className="font-bold text-white">
            התקנה ב-2 צעדים באייפון (Safari):
          </p>
          <p className="flex items-center gap-2">
            <span className="font-bold" style={{ color: accentHex }}>
              1.
            </span>
            <span>לחצו על כפתור השיתוף בתחתית הדפדפן</span>
            <Share className="w-4 h-4 text-sky-400 inline" />
          </p>
          <p className="flex items-center gap-2">
            <span className="font-bold" style={{ color: accentHex }}>
              2.
            </span>
            <span>
              בחרו בתפריט ב-<strong>&quot;הוסף למסך הבית&quot;</strong>
            </span>
            <PlusSquare className="w-4 h-4 text-zinc-300 inline" />
          </p>
        </div>
      )}
    </div>
  );
};
