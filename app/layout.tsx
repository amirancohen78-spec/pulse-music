import type { Metadata, Viewport } from "next";
import { Heebo, Playpen_Sans_Hebrew, Amatic_SC } from "next/font/google";
import "./globals.css";
import PulseRadioPlayer from "@/components/PulseRadioPlayer";
import { Navbar } from "@/components/Navbar";
import { SupportWidget } from "@/components/SupportWidget";
import Link from "next/link";
import { SmartFeatureAssistant } from "@/components/SmartFeatureAssistant";

// מתג הפעלה מהיר לרדיו — שנה ל-true כדי להחזיר את נגן הרדיו לאוויר
const ENABLE_RADIO = false;

const playpen = Playpen_Sans_Hebrew({
  weight: ["500", "700"],
  subsets: ["hebrew", "latin"],
  variable: "--font-playpen",
});

const amatic = Amatic_SC({
  weight: ["700"],
  subsets: ["hebrew", "latin"],
  variable: "--font-amatic",
});

const heebo = Heebo({ subsets: ["hebrew", "latin"] });

const SITE_URL = "https://" + "pulse-il" + ".vercel.app";
const OG_IMAGE_URL =
  "https://" +
  "wkgkzxarqyqmiibhvfsh" +
  ".supabase.co/storage/v1/object/public/tracks/og-cover.png";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
  description: "עמוד אמן דינמי, קישורי מעקב וסטטיסטיקה חיה למוזיקאים עצמאיים",
  manifest: "/manifest.webmanifest",
  verification: {
    google: "sPvb9SPu9h0yPVFcSnPXJBCWrFn5kDD7UNS",
  },
  openGraph: {
    title: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
    description: "עמוד אמן דינמי, קישורי מעקב וסטטיסטיקה חיה למוזיקאים עצמאיים",
    url: SITE_URL,
    siteName: "Pulse Music",
    locale: "he_IL",
    type: "website",
    images: [
      {
        url: OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
    description: "עמוד אמן דינמי, קישורי מעקב וסטטיסטיקה חיה למוזיקאים עצמאיים",
    images: [OG_IMAGE_URL],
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
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="he"
      dir="rtl"
      className={`${playpen.variable} ${amatic.variable}`}
    >
      <head>
        <meta property="og:image" content={OG_IMAGE_URL} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
      </head>
      <body
        className={`${heebo.className} min-h-screen flex flex-col bg-zinc-950 text-white antialiased`}
        suppressHydrationWarning
      >
        <Navbar />
        <div className="flex-1">{children}</div>
        <footer
          className={`border-t border-zinc-800 bg-zinc-950 pt-6 px-4 text-center text-sm text-zinc-400 ${
            ENABLE_RADIO ? "pb-24" : "pb-10"
          }`}
        >
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <span>
              © {new Date().getFullYear()} Pulse Music. כל הזכויות שמורות.
            </span>
            <Link
              href="/privacy"
              className="text-zinc-300 hover:text-emerald-400 underline transition"
            >
              מדיניות פרטיות
            </Link>
          </div>
        </footer>
        {ENABLE_RADIO && <PulseRadioPlayer />}
        <SupportWidget />
        <SmartFeatureAssistant />
      </body>
    </html>
  );
}
