import { NextResponse } from "next/server";

function extractYoutubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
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
    const cleanUrl = videoId
      ? "https://" + "https://youtube.com" + videoId
      : url.trim();

    const oembedUrl =
      "https://" +
      "https://youtube.com" +
      encodeURIComponent(cleanUrl) +
      "&format=json";

    const res = await fetch(oembedUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "לא ניתן היה לשאוב נתונים מהסרטון (ודא שהסרטון ציבורי)" },
        { status: 400 },
      );
    }

    const data = await res.json();
    const fallbackThumb = videoId
      ? "https://" + "https://ytimg.com" + videoId + "/hqdefault.jpg"
      : null;

    return NextResponse.json({
      title: data.title || "",
      author_name: data.author_name || "",
      thumbnail_url: data.thumbnail_url || fallbackThumb,
    });
  } catch {
    return NextResponse.json(
      { error: "שגיאת שרת בשאיבת נתוני YouTube" },
      { status: 500 },
    );
  }
}
