import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pulse Music - פלטפורמה חכמה למוזיקאים",
    short_name: "Pulse Music",
    description:
      "אולפן AI ליוצרים, ניטור קמפיינים חי, רדיו מוזיקאים ועמוד אמן חכם",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#10b981",
    dir: "rtl",
    lang: "he",
    icons: [
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
