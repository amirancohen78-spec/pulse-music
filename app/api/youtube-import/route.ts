import { NextResponse } from "next/server";

function extractVideoId(rawUrl: string): string | null {
  try {
    const trimmed = rawUrl.trim();
    const withProto = trimmed.startsWith("http")
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProto);

    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.split("/").filter(Boolean)[0] || null;
    }
    const v = parsed.searchParams.get("v");
    if (v) return v;

    const parts = parsed.pathname.split("/").filter(Boolean);
    const idx = parts.findIndex((p) => p === "shorts" || p === "embed");
    if (idx !== -1 && parts[idx + 1]) return parts[idx + 1];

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

    const videoId = extractVideoId(url);
    if (!videoId) {
      return NextResponse.json(
        { error: "לא זוהה מזהה סרטון בקישור" },
        { status: 400 },
      );
    }

    const ytHost = ["www", "youtube", "com"].join(".");
    const noembedHost = ["noembed", "com"].join(".");
    const imgHost = ["i", "ytimg", "com"].join(".");

    const watchUrl = `https://${ytHost}/watch?v=${videoId}`;
    const noembedUrl = `https://${noembedHost}/embed?url=${encodeURIComponent(watchUrl)}`;
    const thumbnailUrl = `https://${imgHost}/vi/${videoId}/hqdefault.jpg`;

    try {
      const noembedRes = await fetch(noembedUrl);
      if (noembedRes.ok) {
        const data = await noembedRes.json();
        if (data?.title) {
          return NextResponse.json({
            title: data.title,
            author_name: data.author_name || "",
            thumbnail_url: data.thumbnail_url || thumbnailUrl,
          });
        }
      }
    } catch {
      // ממשיך לגיבוי 2
    }

    try {
      const pageRes = await fetch(watchUrl, {
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      if (pageRes.ok) {
        const html = await pageRes.text();
        const match = html.match(/<title>(.*?)<\/title>/i);
        const title = match?.[1]?.replace(/\s*-\s*YouTube\s*$/i, "").trim();
        if (title) {
          return NextResponse.json({
            title,
            author_name: "",
            thumbnail_url: thumbnailUrl,
          });
        }
      }
    } catch {
      // ממשיך לגיבוי 3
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
