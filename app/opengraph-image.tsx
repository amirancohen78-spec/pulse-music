import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Pulse Music – פלטפורמת שיווק וניטור בזמן אמת למוזיקאים";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function MainOgImage() {
  const bars = [
    35, 65, 45, 90, 100, 70, 50, 85, 95, 60, 40, 80, 90, 55, 35, 85, 95, 65, 45,
    75, 60, 40, 88, 72, 48, 32,
  ];

  return new ImageResponse(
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
      {/* תגית מותג עליונה */}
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

      {/* כותרת מרכזית */}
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
          הבית החכם למוזיקאים ויוצרים
        </div>
        <div
          style={{
            fontSize: "30px",
            fontWeight: 600,
            color: "#a1a1aa",
            maxWidth: "920px",
          }}
        >
          עמוד אמן דינמי • גלריית שירים ואקורדים • קישורי מעקב חיים • אולפן AI
        </div>
      </div>

      {/* ויזואליזציית גלי קול תחתונה */}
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
    { ...size },
  );
}
