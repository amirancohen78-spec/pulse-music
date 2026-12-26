import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import "./globals.css";
import PulseRadioPlayer from "@/components/PulseRadioPlayer";
import { Navbar } from "@/components/Navbar";
import { SupportWidget } from "@/components/SupportWidget";
const heebo = Heebo({ subsets: ["hebrew", "latin"] });

export const metadata: Metadata = {
  title: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
  description: "עמוד אמן דינמי, קישורי מעקב וסטטיסטיקה חיה למוזיקאים עצמאיים",
  manifest: "/manifest.webmanifest",
  verification: {
    google: "sPvb9SPu9h0yPVFcSnPXJBCWrFn5kDD7UNS",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Pulse Music",
  },
};

export const viewport: Viewport = {
  themeColor: "#10b981",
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
        <SupportWidget />
      </body>
    </html>
  );
}
