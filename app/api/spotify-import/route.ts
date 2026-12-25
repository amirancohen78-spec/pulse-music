import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { url } = await req.json();

    if (!url || typeof url !== "string" || !url.includes("spotify.com")) {
      return NextResponse.json(
        { error: "נא להזין קישור תקין של Spotify" },
        { status: 400 },
      );
    }

    const oembedUrl = `https://spotify.com{encodeURIComponent(url.trim())}`;
    const res = await fetch(oembedUrl, { cache: "no-store" });

    if (!res.ok) {
      return NextResponse.json(
        { error: "לא הצלחנו לשאוב פרטים מהקישור. ודא שהקישור ציבורי ותקין." },
        { status: 400 },
      );
    }

    const data = await res.json();

    return NextResponse.json({
      title: data.title || "",
      thumbnail_url: data.thumbnail_url || "",
      provider_name: data.provider_name || "Spotify",
    });
  } catch {
    return NextResponse.json(
      { error: "שגיאה בחיבור לספוטיפיי" },
      { status: 500 },
    );
  }
}
