import { NextResponse } from "next/server";

function extractYoutubeVideoId(rawUrl: string): string | null {
  try {
    const normalized = rawUrl.trim().startsWith("http")
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`;
    const parsed = new URL(normalized);

    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.replace("/", "").split("/")[0] || null;
    }
    if (parsed.searchParams.get("v")) {
      return parsed.searchParams.get("v");
    }
    const parts = parsed.pathname.split("/").filter(Boolean);
    const markerIdx = parts.findIndex((p) => p === "shorts" || p === "embed");
    if (markerIdx !== -1 && parts[markerIdx + 1]) {
      return parts[markerIdx + 1];
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const { url } = await req.json();
    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "יש להזין קישור תקין של YouTube" },
        { status: 400 },
      );
    }

    const videoId = extractYoutubeVideoId(url);
    const cleanUrl = videoId ? `https://youtube.com{videoId}` : url.trim();

    const encodedUrl = encodeURIComponent(cleanUrl);
    const endpoints = [
      `https://youtube.com{encodedUrl}&format=json`,
      `https://noembed.com{encodedUrl}`,
    ];

    for (const endpoint of endpoints) {
      try {
        const res = await fetch(endpoint, {
          headers: { "User-Agent": "Mozilla/5.0" },
        });
        if (res.ok) {
          const data = await res.json();
          if (data && !data.error && (data.title || data.thumbnail_url)) {
            const fallbackThumb = videoId
              ? `https://ytimg.com{videoId}/hqdefault.jpg`
              : null;

            return NextResponse.json({
              title: data.title || "",
              author_name: data.author_name || "",
              thumbnail_url: data.thumbnail_url || fallbackThumb,
            });
          }
        }
      } catch {
        // ממשיך לנקודת הקצה הבאה במקרה של כשל
      }
    }

    return NextResponse.json(
      { error: "לא ניתן היה לשאוב נתונים מהסרטון (ודא שהקישור תקין וציבורי)" },
      { status: 400 },
    );
  } catch {
    return NextResponse.json(
      { error: "שגיאת שרת בשאיבת נתוני YouTube" },
      { status: 500 },
    );
  }
}
