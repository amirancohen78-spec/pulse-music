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

    // 1. YouTube (עם גיבוי מלא גם אם oEmbed חסום)
    if (platform === "youtube") {
      const videoId = extractYouTubeId(cleanUrl);
      const canonicalUrl = videoId ? `https://youtube.com{videoId}` : cleanUrl;
      const hqThumb = videoId ? `https://ytimg.com{videoId}/hqdefault.jpg` : "";

      let title = "סרטון YouTube";
      let author = "";

      try {
        const res = await fetch(
          `https://youtube.com{encodeURIComponent(canonicalUrl)}&format=json`,
          {
            cache: "no-store",
            headers: { "User-Agent": "Mozilla/5.0" },
          },
        );
        if (res.ok) {
          const data = await res.json();
          if (data.title) title = data.title;
          if (data.author_name) author = data.author_name;
        }
      } catch {
        // ממשיכים עם תמונת העטיפה של יוטיוב גם אם oEmbed נחסם
      }

      return NextResponse.json({
        platform,
        platformLabel: "YouTube",
        title,
        author,
        thumbnail_url: hqThumb,
      });
    }

    // 2. Spotify
    if (platform === "spotify") {
      let title = "שיר ב-Spotify";
      let thumbnail_url = "";

      try {
        const res = await fetch(
          `https://spotify.com{encodeURIComponent(cleanUrl)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const data = await res.json();
          if (data.title) title = data.title;
          if (data.thumbnail_url) thumbnail_url = data.thumbnail_url;
        }
      } catch {
        // גיבוי שקט
      }

      return NextResponse.json({
        platform,
        platformLabel: "Spotify",
        title,
        author: "",
        thumbnail_url,
      });
    }

    // 3. SoundCloud
    if (platform === "soundcloud") {
      let title = "רצועה ב-SoundCloud";
      let author = "";
      let thumbnail_url = "";

      try {
        const res = await fetch(
          `https://soundcloud.com{encodeURIComponent(cleanUrl)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const data = await res.json();
          if (data.title) title = data.title;
          if (data.author_name) author = data.author_name;
          if (data.thumbnail_url) thumbnail_url = data.thumbnail_url;
        }
      } catch {
        // גיבוי שקט
      }

      return NextResponse.json({
        platform,
        platformLabel: "SoundCloud",
        title,
        author,
        thumbnail_url,
      });
    }

    // 4. TikTok
    if (platform === "tiktok") {
      let title = "סאונד ב-TikTok";
      let author = "";
      let thumbnail_url = "";

      try {
        const res = await fetch(
          `https://tiktok.com{encodeURIComponent(cleanUrl)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const data = await res.json();
          if (data.title) title = data.title;
          if (data.author_name) author = data.author_name;
          if (data.thumbnail_url) thumbnail_url = data.thumbnail_url;
        }
      } catch {
        // גיבוי שקט
      }

      return NextResponse.json({
        platform,
        platformLabel: "TikTok",
        title,
        author,
        thumbnail_url,
      });
    }

    // 5. Apple Music
    const parts = cleanUrl.split("/").filter(Boolean);
    const slugPart = parts[parts.length - 2] || parts[parts.length - 1] || "";
    const readableTitle =
      decodeURIComponent(slugPart).replace(/-/g, " ") || "שיר ב-Apple Music";

    return NextResponse.json({
      platform,
      platformLabel: "Apple Music",
      title: readableTitle,
      author: "",
      thumbnail_url: "",
    });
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
