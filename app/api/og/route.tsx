import { ImageResponse } from "next/og";

export const runtime = "edge";

function fixHebrew(text: string): string {
  return text
    .split(" ")
    .reverse()
    .map((word) =>
      /[\u0590-\u05FF]/.test(word) ? word.split("").reverse().join("") : word,
    )
    .join(" ");
}

export async function GET() {
  const bars = [
    35, 65, 45, 90, 100, 70, 50, 85, 95, 60, 40, 80, 90, 55, 35, 85, 95, 65, 45,
    75, 60, 40, 88, 72, 48, 32,
  ];

  const mainTitle = fixHebrew("הבית החכם למוזיקאים ויוצרים");
  const subTitle = fixHebrew(
    "עמוד אמן דינמי • גלריית שירים ואקורדים • קישורי מעקב חיים • אולפן AI",
  );

  const imgRes = new ImageResponse(
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "56px 64px",
        background:
          "radial-gradient(circle at 50% 25%, #10b98140 0%, #09090b 70%)",
        border: "6px solid #10b98155",
        color: "#ffffff",
        fontFamily: "sans-serif",
        textAlign: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          padding: "12px 28px",
          borderRadius: "999px",
          backgroundColor: "#10b98125",
          border: "2px solid #10b98170",
          color: "#34d399",
          fontSize: "24px",
          fontWeight: 800,
        }}
      >
        <span>PULSE MUSIC • SMART ARTIST PLATFORM</span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "16px",
        }}
      >
        <div
          style={{
            fontSize: "64px",
            fontWeight: 900,
            lineHeight: 1.15,
            color: "#ffffff",
          }}
        >
          {mainTitle}
        </div>
        <div
          style={{
            fontSize: "28px",
            fontWeight: 600,
            color: "#a1a1aa",
            maxWidth: "960px",
          }}
        >
          {subTitle}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: "10px",
          height: "90px",
        }}
      >
        {bars.map((h, i) => (
          <div
            key={i}
            style={{
              width: "16px",
              height: `${Math.round((h / 100) * 90)}px`,
              borderRadius: "999px",
              backgroundColor: i % 2 === 0 ? "#10b981" : "#34d399",
            }}
          />
        ))}
      </div>
    </div>,
    { width: 1200, height: 630 },
  );

  const buffer = await imgRes.arrayBuffer();

  return new Response(buffer, {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Content-Length": buffer.byteLength.toString(),
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
