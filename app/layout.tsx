import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import "./globals.css";
import PulseRadioPlayer from "@/components/PulseRadioPlayer";
import { Navbar } from "@/components/Navbar";
import { SupportWidget } from "@/components/SupportWidget";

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
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="he" dir="rtl" suppressHydrationWarning>
      <head>
        <meta property="og:image" content={OG_IMAGE_URL} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
      </head>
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
