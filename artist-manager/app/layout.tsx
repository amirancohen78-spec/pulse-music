import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://vercel.app"),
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
    url: "https://vercel.app",
    siteName: "Pulse Music",
    locale: "he_IL",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים",
    description:
      "עמוד אמן דינמי, גלריית שירים ואקורדים, קישורי מעקב וסטטיסטיקה חיה למוזיקאים עצמאיים",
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
