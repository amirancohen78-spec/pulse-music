import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background:
          "linear-gradient(135deg, #09090b 0%, #18181b 50%, #064e3b 100%)",
        borderRadius: "110px",
        color: "#10b981",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ fontSize: 180, fontWeight: 900, lineHeight: 1 }}>PM</div>
      <div
        style={{
          fontSize: 44,
          fontWeight: 700,
          color: "#ffffff",
          marginTop: 12,
        }}
      >
        PULSE MUSIC
      </div>
    </div>,
    { ...size },
  );
}
