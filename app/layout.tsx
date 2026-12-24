import type { Metadata } from "next";
import { Heebo } from "next/font/google";
import "./globals.css";
import PulseRadioPlayer from "@/components/PulseRadioPlayer";
import { Navbar } from "@/components/Navbar";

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
    <html lang="he" dir="rtl" suppressHydrationWarning>
      <body
        className={`${heebo.className} min-h-screen bg-white text-neutral-900 antialiased pb-20`}
        suppressHydrationWarning
      >
        <Navbar />
        {children}
        <PulseRadioPlayer />
      </body>
    </html>
  );
}
