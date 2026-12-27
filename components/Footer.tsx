"use client";

import { useRouter } from "next/navigation";

export default function Footer() {
  const router = useRouter();

  return (
    <footer className="relative z-[9999] border-t border-zinc-800 bg-zinc-950 pt-6 pb-24 px-4 text-sm text-zinc-400">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <span>
          © {new Date().getFullYear()} Pulse Music. כל הזכויות שמורות.
        </span>
        <button
          type="button"
          onClick={() => router.push("/privacy")}
          className="text-zinc-200 hover:text-emerald-400 underline cursor-pointer transition font-medium px-3 py-1"
        >
          מדיניות פרטיות
        </button>
      </div>
    </footer>
  );
}
