import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-6 text-center text-white">
      <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-4 py-1.5 text-sm text-purple-300">
        <span>⚡</span>
        <span>פלטפורמת שיווק חכם וניטור בזמן אמת למוזיקאים</span>
      </div>

      <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
        הפוך כל האזנה לקמפיין מדיד עם{" "}
        <span className="bg-gradient-to-l from-purple-400 to-pink-500 bg-clip-text text-transparent">
          Pulse Music
        </span>
      </h1>

      <p className="mt-6 max-w-xl text-lg text-zinc-400">
        עמוד אמן דינמי (Smart Link), נגן הצצה (Hook Player) ומעקב המרות חי בזמן
        אמת בכל המדיות – במקום אחד.
      </p>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/dashboard"
          className="rounded-xl bg-purple-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-purple-600/25 transition hover:bg-purple-500"
        >
          כניסה לדשבורד אמן 📊
        </Link>

        <Link
          href="/amiran"
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-6 py-3.5 text-base font-semibold text-zinc-200 transition hover:bg-zinc-800"
        >
          צפייה בעמוד אמן לדוגמה 🎵
        </Link>
      </div>
    </main>
  );
}
