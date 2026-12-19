import type { Metadata } from "next";
import { Heebo } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const heebo = Heebo({ subsets: ["hebrew", "latin"] });

export const metadata: Metadata = {
  title: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
  description: "עמוד אמן דינמי, קישורי מעקב וסטטיסטיקה חיה למוזיקאים עצמאיים",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="he" dir="rtl">
      <body className={`${heebo.className} bg-zinc-950 text-white antialiased`}>
        {children}

        {/* תפריט ניווט זמני לבדיקת מסכים */}
        <nav className="fixed bottom-4 left-4 z-50 flex gap-2 rounded-full border border-zinc-700 bg-zinc-900/90 p-2 text-xs text-white shadow-lg backdrop-blur">
          <Link
            href="/"
            className="rounded-full px-3 py-1.5 transition hover:bg-zinc-700"
          >
            🏠 בית
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full px-3 py-1.5 transition hover:bg-zinc-700"
          >
            📊 דשבורד
          </Link>
          <Link
            href="/demo"
            className="rounded-full px-3 py-1.5 transition hover:bg-zinc-700"
          >
            🎵 עמוד אמן
          </Link>
        </nav>
      </body>
    </html>
  );
}
