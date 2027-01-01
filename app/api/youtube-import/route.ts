import { NextResponse } from "next/server";

function extractYoutubeVideoId(rawUrl: string): string | null {
  try {
    const trimmed = rawUrl.trim();
    const withProtocol = trimmed.startsWith("http")
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);

    if (parsed.hostname.includes("youtu.be")) {
      const seg = parsed.pathname.split("/").filter(Boolean)[0];
      return seg || null;
    }
    const vParam = parsed.searchParams.get("v");
    if (vParam) {
      return vParam;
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
    if (!videoId) {
      return NextResponse.json(
        { error: "לא זוהה מזהה סרטון תקין בקישור YouTube" },
        { status: 400 },
      );
    }

    const watchUrl = new URL("https://youtube.com");
    watchUrl.searchParams.set("v", videoId);

    const ytOembed = new URL("https://youtube.com");
    ytOembed.searchParams.set("url", watchUrl.toString());
    ytOembed.searchParams.set("format", "json");

    const noembedUrl = new URL("https://noembed.com");
    noembedUrl.searchParams.set("url", watchUrl.toString());

    const fallbackThumb = `https://ytimg.com{videoId}/hqdefault.jpg`;

    for (const endpoint of [ytOembed.toString(), noembedUrl.toString()]) {
      try {
        const res = await fetch(endpoint, {
          headers: { "User-Agent": "Mozilla/5.0" },
        });
        if (res.ok) {
          const data = await res.json();
          if (data && !data.error && data.title) {
            return NextResponse.json({
              title: data.title,
              author_name: data.author_name || "",
              thumbnail_url: data.thumbnail_url || fallbackThumb,
            });
          }
        }
      } catch {
        // ממשיך לנקודת הקצה הבאה
      }
    }

    // גיבוי נוסף: שליפת כותרת ישירות מתגית <title> של עמוד הסרטון
    try {
      const pageRes = await fetch(watchUrl.toString(), {
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      if (pageRes.ok) {
        const html = await pageRes.text();
        const match = html.match(/<title>(.*?)<\/title>/i);
        const rawTitle = match?.[1]?.replace(/\s*-\s*YouTube\s*$/i, "").trim();
        if (rawTitle) {
          return NextResponse.json({
            title: rawTitle,
            author_name: "",
            thumbnail_url: fallbackThumb,
          });
        }
      }
    } catch {
      // מתעלם
    }

    return NextResponse.json({
      title: "",
      author_name: "",
      thumbnail_url: fallbackThumb,
    });
  } catch {
    return NextResponse.json(
      { error: "שגיאת שרת בשאיבת נתוני YouTube" },
      { status: 500 },
    );
  }
}
