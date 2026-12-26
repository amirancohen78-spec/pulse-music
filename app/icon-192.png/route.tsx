import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "192px",
        height: "192px",
        borderRadius: "42px",
        background:
          "radial-gradient(circle at 30% 20%, #10b98140 0%, #09090b 75%)",
        border: "4px solid #10b981",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: "6px",
          height: "64px",
        }}
      >
        {[32, 56, 40, 64, 48, 28].map((h, i) => (
          <div
            key={i}
            style={{
              width: "10px",
              height: `${h}px`,
              borderRadius: "999px",
              backgroundColor: i % 2 === 0 ? "#34d399" : "#10b981",
            }}
          />
        ))}
      </div>
      <span
        style={{
          color: "#ffffff",
          fontSize: "20px",
          fontWeight: 900,
          letterSpacing: "1px",
          fontFamily: "sans-serif",
        }}
      >
        PULSE
      </span>
    </div>,
    { width: 192, height: 192 },
  );
}
