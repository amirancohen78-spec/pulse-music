import Link from "next/link";

export default function Footer() {
  return (
    <footer className="relative z-40 border-t border-zinc-800 bg-zinc-950 pt-6 pb-28 px-4 text-sm text-zinc-400">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center sm:justify-start gap-6">
        <span>
          © {new Date().getFullYear()} Pulse Music. כל הזכויות שמורות.
        </span>
        <span className="text-zinc-700">|</span>
        <Link
          href="/privacy"
          className="text-emerald-400 hover:text-emerald-300 underline font-bold py-2 px-3 transition"
        >
          מדיניות פרטיות
        </Link>
      </div>
    </footer>
  );
}
