"use client";

import { useRouter } from "next/navigation";

export default function Footer() {
  const router = useRouter();

  return (
    <footer className="relative z-[9999] border-t border-zinc-800 bg-zinc-950 pt-6 pb-24 px-4 text-sm text-zinc-400">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center sm:justify-start gap-6">
        <span>
          © {new Date().getFullYear()} Pulse Music. כל הזכויות שמורות.
        </span>
        <span className="text-zinc-700">|</span>
        <button
          type="button"
          onClick={() => router.push("/privacy")}
          className="relative z-[9999] text-emerald-400 hover:text-emerald-300 underline cursor-pointer transition font-medium py-1 px-2"
        >
          מדיניות פרטיות
        </button>
      </div>
    </footer>
  );
}
