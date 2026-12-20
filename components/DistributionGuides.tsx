"use client";

import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Circle,
  PlaySquare,
  Disc3,
  Music2,
  Sparkles,
} from "lucide-react";

type GuideTab = "spotify" | "youtube" | "tiktok" | "checklist";

export default function DistributionGuides() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<GuideTab>("spotify");
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  const toggleStep = (id: string) => {
    setCheckedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const checklistItems = [
    {
      id: "wav",
      text: "קובץ מאסטר סופי בפורמט WAV איכותי (44.1kHz / 16-24 bit)",
    },
    {
      id: "cover",
      text: "תמונת עטיפה מרובעת ברזולוציית 3000x3000 פיקסלים ללא טקסט מיותר",
    },
    {
      id: "dist",
      text: "העלאה למפיץ דיגיטלי (DistroKid / TuneCore / Amuse) לפחות 3 שבועות מראש",
    },
    {
      id: "pitch",
      text: "הגשת השיר לפלייליסטים מתוך חשבון Spotify for Artists (Pitching)",
    },
    {
      id: "yt",
      text: "העלאת הקליפ / קליפ מילים ל-YouTube עם קישור לעמוד האמן ב-Pulse Music בתיאור",
    },
    {
      id: "hook",
      text: "חיתוך קטע שיא (15–30 שניות) והעלאת טיזר ל-TikTok ו-Instagram Reels",
    },
  ];

  return (
    <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-500/15 text-sky-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              אקדמיית ההפצה: מדריכים להעלאה ל-Spotify, YouTube ושאר המדיות
            </h3>
            <p className="text-xs text-zinc-400">
              צעד-אחר-צעד איך להוציא את השיר לאוויר בצורה מקצועית ולקבל מקסימום
              חשיפה
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="px-3.5 py-1.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-bold cursor-pointer transition"
        >
          {isOpen ? "סגור מדריכים" : "פתח מדריכי הפצה"}
        </button>
      </div>
      {isOpen && (
        <div className="pt-3 border-t border-zinc-800 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab("spotify")}
              className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                activeTab === "spotify"
                  ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                  : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              <Disc3 className="w-4 h-4" />
              <span>Spotify & Apple</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("youtube")}
              className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                activeTab === "youtube"
                  ? "bg-red-500/20 border-red-500 text-red-300"
                  : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              <PlaySquare className="w-4 h-4" />
              <span>YouTube & Music</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("tiktok")}
              className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                activeTab === "tiktok"
                  ? "bg-pink-500/20 border-pink-500 text-pink-300"
                  : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              <Music2 className="w-4 h-4" />
              <span>TikTok & Reels</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("checklist")}
              className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                activeTab === "checklist"
                  ? "bg-amber-500/20 border-amber-500 text-amber-300"
                  : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>צ׳ק-ליסט השקה</span>
            </button>
          </div>

          {activeTab === "spotify" && (
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2.5 text-xs text-zinc-300 leading-relaxed">
              <h4 className="text-sm font-bold text-emerald-400">
                איך מעלים שיר ל-Spotify, Apple Music, Deezer ו-SoundCloud:
              </h4>
              <ol className="list-decimal list-inside space-y-2">
                <li>
                  <strong className="text-white">
                    בחירת מפיץ דיגיטלי (Distributor):
                  </strong>{" "}
                  אמנים עצמאיים מעלים שירים דרך מפיץ כמו{" "}
                  <span className="text-emerald-300">
                    DistroKid, TuneCore, CD Baby או Amuse
                  </span>
                  . המפיץ מפיץ את השיר אוטומטית לכל הפלטפורמות ומנפיק קוד ISRC
                  רשמי.
                </li>
                <li>
                  <strong className="text-white">תזמון נכון (חובה!):</strong>{" "}
                  העלה את השיר למפיץ לפחות{" "}
                  <span className="text-emerald-300">
                    21 יום לפני תאריך היציאה
                  </span>
                  . כך השיר מופיע מראש בחשבון ה-Spotify for Artists שלך ותוכל
                  להגיש אותו לעורכי הפלייליסטים הרשמיים.
                </li>
                <li>
                  <strong className="text-white">חיבור ל-Pulse Music:</strong>{" "}
                  קבל מהמפיץ את קישורי ה-Pre-Save וה-Spotify URL, הדבק אותם
                  בהגדרות הפרופיל כאן למעלה, ושתף קישור אחד חכם לכל הקהל!
                </li>
              </ol>
            </div>
          )}

          {activeTab === "youtube" && (
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2.5 text-xs text-zinc-300 leading-relaxed">
              <h4 className="text-sm font-bold text-red-400">
                איך מעלים קליפ או שיר ל-YouTube ו-YouTube Music בצורה מנצחת:
              </h4>
              <ol className="list-decimal list-inside space-y-2">
                <li>
                  <strong className="text-white">כותרת ברורה ומדויקת:</strong>{" "}
                  כתוב בפורמט{" "}
                  <span className="text-red-300">
                    שם האמן - שם השיר (Official Music Video / Audio)
                  </span>{" "}
                  כדי שאלגוריתם המוזיקה יזהה את הרצועה.
                </li>
                <li>
                  <strong className="text-white">
                    שורה ראשונה בתיאור הסרטון:
                  </strong>{" "}
                  שים ממש בשורה הראשונה את הקישור לעמוד האמן שלך ב-Pulse Music
                  (עם קוד מעקב `youtube`) כדי להפנות צופים להאזנה בספוטיפיי
                  ולהרשמה לעדכונים.
                </li>
                <li>
                  <strong className="text-white">קטגוריית Music ותגיות:</strong>{" "}
                  בהגדרות הסרטון בחר קטגוריה{" "}
                  <span className="text-red-300">Music</span>, הוסף את מילות
                  השיר בתיאור (עוזר בחיפושים בגוגל וביוטיוב), והעלה תמונת
                  Thumbnail חדה.
                </li>
              </ol>
            </div>
          )}
          {activeTab === "tiktok" && (
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2.5 text-xs text-zinc-300 leading-relaxed">
              <h4 className="text-sm font-bold text-pink-400">
                איך הופכים סאונד ב-TikTok ו-Instagram Reels למנוע צמיחה:
              </h4>
              <ol className="list-decimal list-inside space-y-2">
                <li>
                  <strong className="text-white">בחירת קטע השיא (Hook):</strong>{" "}
                  בהעלאה דרך המפיץ הדיגיטלי, סמן בדיוק את השנייה שבה מתחיל
                  הפזמון או המשפט הכי חזק בשיר (כפי שזיהה עבורך אולפן ה-AI
                  שלנו).
                </li>
                <li>
                  <strong className="text-white">
                    התחלה שבועיים לפני ההשקה:
                  </strong>{" "}
                  העלה 3–5 סרטונים קצרים עם הסאונד המקורי עוד לפני שהשיר המלא
                  יוצא, ושים בביו את קישור ה-Pre-Save שלך.
                </li>
                <li>
                  <strong className="text-white">בדיקת A/B:</strong> צור ב-Pulse
                  Music קישור נפרד לכל סרטון ויראלי כדי לראות איזה רעיון מביא
                  הכי הרבה מעריצים אמיתיים.
                </li>
              </ol>
            </div>
          )}

          {activeTab === "checklist" && (
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2.5 text-xs">
              <h4 className="text-sm font-bold text-amber-400 mb-2">
                צ׳ק-ליסט השקה חכם (סמן V ליד כל שלב שהשלמת):
              </h4>
              <div className="space-y-2">
                {checklistItems.map((item) => {
                  const done = Boolean(checkedSteps[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleStep(item.id)}
                      className={`w-full p-2.5 rounded-xl border text-right flex items-center gap-2.5 transition cursor-pointer ${
                        done
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700"
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-500 shrink-0" />
                      )}
                      <span className={done ? "line-through opacity-80" : ""}>
                        {item.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
