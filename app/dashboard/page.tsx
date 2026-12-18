import Link from "next/link";
import { Activity, BarChart3, Music2, ArrowLeft, Sparkles } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white flex flex-col justify-between px-4 py-12">
      <div className="max-w-4xl mx-auto w-full text-center space-y-8 my-auto">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
          <Sparkles className="w-4 h-4" />
          <span>פלטפורמת השיווק החכמה למוזיקאים עצמאיים</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          להפוך כל סרטון בטיקטוק{" "}
          <span className="text-emerald-400">להאזנות אמיתיות</span>
        </h1>

        <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
          עמוד אמן דינמי עם נגן Hook מובנה, מעבר חלק מ-Pre-Save להשקה, ודשבורד
          דופק חי (Pulse) שמראה לך בדיוק איזה סרטון מביא מאזינים לספוטיפיי.
        </p>

        <div className="pt-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-lg transition shadow-xl"
          >
            <span>כניסה לדשבורד האמן</span>
            <ArrowLeft className="w-5 h-5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-10 text-right">
          <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-5 space-y-2">
            <Music2 className="w-6 h-6 text-emerald-400" />
            <h3 className="font-bold text-base">עמוד אמן חכם (Artist Hub)</h3>
            <p className="text-xs text-zinc-400">
              כתובת קבועה עם טעימת אודיו מהירה, קישורים לכל הפלטפורמות ואיסוף
              קהל מעריצים.
            </p>
          </div>

          <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-5 space-y-2">
            <Activity className="w-6 h-6 text-blue-400" />
            <h3 className="font-bold text-base">דופק חי (Pulse 24h)</h3>
            <p className="text-xs text-zinc-400">
              מעקב בזמן אמת אחרי כניסות והאזנות ב-48 השעות הקריטיות של השקת
              השיר, עם סינון בוטים אוטומטי.
            </p>
          </div>

          <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-5 space-y-2">
            <BarChart3 className="w-6 h-6 text-amber-400" />
            <h3 className="font-bold text-base">השוואת Hooks (A/B)</h3>
            <p className="text-xs text-zinc-400">
              גלה איזה קטע מהשיר ואיזו פלטפורמה מייצרים את אחוז ההמרה הגבוה
              ביותר כדי לשכפל הצלחות.
            </p>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-zinc-600 pt-12">
        Pulse Music MVP • נבנה עבור מוזיקאים עצמאיים
      </footer>
    </main>
  );
}
