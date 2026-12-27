import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import PulseRadioPlayer from "../../components/PulseRadioPlayer";
import { Navbar } from "../../components/Navbar";
import { SupportWidget } from "../../components/SupportWidget";
import Footer from "../../components/Footer";

const heebo = Heebo({ subsets: ["hebrew", "latin"] });

const SITE_URL = "https://" + "pulse-il" + ".vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
  description:
    "עמוד אמן דינמי, גלריית שירים ואקורדים, קישורי מעקב וסטטיסטיקה חיה למוזיקאים עצמאיים",
  manifest: "/manifest.webmanifest",
  verification: {
    google: "sPvb9SPu9h0yPVFcSnPXJBCWrFn5kDD7UNS",
  },
  openGraph: {
    title: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
    description:
      "עמוד אמן דינמי, גלריית שירים ואקורדים, קישורי מעקב וסטטיסטיקה חיה למוזיקאים עצמאיים",
    url: SITE_URL,
    siteName: "Pulse Music",
    locale: "he_IL",
    type: "website",
    images: [
      {
        url: SITE_URL + "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
    description:
      "עמוד אמן דינמי, גלריית שירים ואקורדים, קישורי מעקב וסטטיסטיקה חיה למוזיקאים עצמאיים",
    images: [SITE_URL + "/opengraph-image"],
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
        className={`${heebo.className} min-h-screen flex flex-col bg-white text-neutral-900 antialiased pb-20`}
        suppressHydrationWarning
      >
        <Navbar />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-neutral-200 bg-neutral-50 py-6 px-4 text-center text-sm text-neutral-500">
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <span>
              © {new Date().getFullYear()} Pulse Music. כל הזכויות שמורות.
            </span>
            <Link
              href="/privacy"
              className="text-neutral-700 hover:text-emerald-600 underline transition"
            >
              מדיניות פרטיות
            </Link>
          </div>
        </footer>
        <PulseRadioPlayer />
        <SupportWidget />
        <Footer />
      </body>
    </html>
  );
}
