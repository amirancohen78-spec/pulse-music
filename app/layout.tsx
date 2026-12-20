import type { Metadata } from "next";
import { Heebo } from "next/font/google";
import "./globals.css";
import PulseRadioPlayer from "@/components/PulseRadioPlayer";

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
        <PulseRadioPlayer />
      </body>
    </html>
  );
}
