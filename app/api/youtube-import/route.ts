import { NextResponse } from "next/server";

function extractYoutubeVideoId(rawUrl: string): string | null {
  try {
    const trimmed = rawUrl.trim();
    const withProtocol = trimmed.startsWith("http")
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);

    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.split("/").filter(Boolean)[0] || null;
    }
    const vParam = parsed.searchParams.get("v");
    if (vParam) return vParam;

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
    if (!videoId) {
      return NextResponse.json(
        { error: "לא זוהה מזהה סרטון תקין בקישור YouTube" },
        { status: 400 },
      );
    }

    const ytHost = ["www", "youtube", "com"].join(".");
    const imgHost = ["i", "ytimg", "com"].join(".");

    const watchUrl = `https://${ytHost}/watch?v=${videoId}`;
    const oembedUrl = `https://${ytHost}/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
    const thumbnailUrl = `https://${imgHost}/vi/${videoId}/hqdefault.jpg`;

    try {
      const res = await fetch(oembedUrl, {
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json({
          title: data.title || "",
          author_name: data.author_name || "",
          thumbnail_url: data.thumbnail_url || thumbnailUrl,
        });
      }
    } catch {
      // ממשיך לגיבוי תמונת הסרטון
    }

    return NextResponse.json({
      title: "",
      author_name: "",
      thumbnail_url: thumbnailUrl,
    });
  } catch {
    return NextResponse.json(
      { error: "שגיאת שרת בשאיבת נתוני YouTube" },
      { status: 500 },
    );
  }
}
