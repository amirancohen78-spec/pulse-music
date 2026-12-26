import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "512px",
        height: "512px",
        borderRadius: "112px",
        background:
          "radial-gradient(circle at 30% 20%, #10b98145 0%, #09090b 75%)",
        border: "10px solid #10b981",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "26px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: "16px",
          height: "170px",
        }}
      >
        {[85, 148, 106, 170, 128, 74].map((h, i) => (
          <div
            key={i}
            style={{
              width: "26px",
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
          fontSize: "54px",
          fontWeight: 900,
          letterSpacing: "3px",
          fontFamily: "sans-serif",
        }}
      >
        PULSE
      </span>
    </div>,
    { width: 512, height: 512 },
  );
}
