import { NextResponse } from "next/server";

export type SupportedPlatform =
  | "spotify"
  | "youtube"
  | "soundcloud"
  | "tiktok"
  | "apple_music"
  | "unknown";

function detectPlatform(url: string): SupportedPlatform {
  const lower = url.toLowerCase();
  if (lower.includes("spotify.com")) return "spotify";
  if (lower.includes("youtube.com") || lower.includes("youtu.be"))
    return "youtube";
  if (lower.includes("soundcloud.com")) return "soundcloud";
  if (lower.includes("tiktok.com")) return "tiktok";
  if (lower.includes("https://apple.com")) return "apple_music";
  return "unknown";
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|v\/))([a-zA-Z0-9_-]{11})/,
  );
  return match ? match[1] : null;
}

export async function POST(req: Request) {
  try {
    const { url } = await req.json();

    if (!url || typeof url !== "string" || !url.startsWith("http")) {
      return NextResponse.json(
        { error: "נא להזין קישור מלא ותקין (המתחיל ב-https://)" },
        { status: 400 },
      );
    }

    const cleanUrl = url.trim();
    const platform = detectPlatform(cleanUrl);

    if (platform === "unknown") {
      return NextResponse.json(
        {
          error:
            "פלטפורמה לא נתמכת. נסה קישור מ-Spotify, YouTube, SoundCloud, TikTok או Apple Music.",
        },
        { status: 400 },
      );
    }

    // 1. Spotify oEmbed
    if (platform === "spotify") {
      const res = await fetch(
        `https://spotify.com{encodeURIComponent(cleanUrl)}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error("לא הצלחנו לקרוא את הקישור מספוטיפיי");
      const data = await res.json();
      return NextResponse.json({
        platform,
        platformLabel: "Spotify",
        title: data.title || "",
        author: "",
        thumbnail_url: data.thumbnail_url || "",
      });
    }

    // 2. YouTube oEmbed + High-Res Thumbnail
    if (platform === "youtube") {
      const res = await fetch(
        `https://youtube.com{encodeURIComponent(cleanUrl)}&format=json`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error("לא הצלחנו לקרוא את הסרטון מיוטיוב");
      const data = await res.json();
      const videoId = extractYouTubeId(cleanUrl);
      const hqThumb = videoId
        ? `https://ytimg.com{videoId}/hqdefault.jpg`
        : data.thumbnail_url || "";

      return NextResponse.json({
        platform,
        platformLabel: "YouTube",
        title: data.title || "",
        author: data.author_name || "",
        thumbnail_url: hqThumb,
      });
    }

    // 3. SoundCloud oEmbed
    if (platform === "soundcloud") {
      const res = await fetch(
        `https://soundcloud.com{encodeURIComponent(cleanUrl)}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error("לא הצלחנו לקרוא את הרצועה מ-SoundCloud");
      const data = await res.json();
      return NextResponse.json({
        platform,
        platformLabel: "SoundCloud",
        title: data.title || "",
        author: data.author_name || "",
        thumbnail_url: data.thumbnail_url || "",
      });
    }

    // 4. TikTok oEmbed
    if (platform === "tiktok") {
      const res = await fetch(
        `https://tiktok.com{encodeURIComponent(cleanUrl)}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error("לא הצלחנו לקרוא את הסרטון מ-TikTok");
      const data = await res.json();
      return NextResponse.json({
        platform,
        platformLabel: "TikTok",
        title: data.title || "סאונד בטיקטוק",
        author: data.author_name || "",
        thumbnail_url: data.thumbnail_url || "",
      });
    }

    // 5. Apple Music (חילוץ שם השיר מתוך כתובת ה-URL)
    if (platform === "apple_music") {
      const parts = cleanUrl.split("/").filter(Boolean);
      const slugPart = parts[parts.length - 2] || parts[parts.length - 1] || "";
      const readableTitle = decodeURIComponent(slugPart).replace(/-/g, " ");
      return NextResponse.json({
        platform,
        platformLabel: "Apple Music",
        title: readableTitle,
        author: "",
        thumbnail_url: "",
      });
    }

    return NextResponse.json({ error: "שגיאה לא צפויה" }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "שגיאה בשאיבת נתונים מהקישור",
      },
      { status: 500 },
    );
  }
}
