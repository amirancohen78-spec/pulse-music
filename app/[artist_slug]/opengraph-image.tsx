import { ImageResponse } from "next/og";
import { supabase } from "@/lib/supabase";
import { getArtistTheme } from "@/lib/themes";

export const runtime = "edge";
export const alt = "Pulse Music • Artist Page";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ artist_slug: string }>;
}) {
  const { artist_slug } = await params;
  const cleanSlug = decodeURIComponent(artist_slug).trim().toLowerCase();

  const { data: artist } = await supabase
    .from("artists")
    .select("*")
    .ilike("artist_slug", cleanSlug)
    .maybeSingle();

  const artistName = artist?.artist_name || cleanSlug;
  const trackTitle = artist?.presave_track_title || "הסינגל החדש";
  const coverUrl = artist?.cover_url || null;
  const theme = getArtistTheme(artist?.theme_color);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        background: `linear-gradient(135deg, #09090b 0%, #18181b 60%, ${theme.hex}33 100%)`,
        padding: "60px 75px",
        color: "white",
        fontFamily: "sans-serif",
      }}
    >
      {/* צד שמאל: תמונת העטיפה */}
      <div
        style={{
          display: "flex",
          width: "380px",
          height: "380px",
          borderRadius: "36px",
          overflow: "hidden",
          border: `4px solid ${theme.hex}`,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.8)",
          backgroundColor: "#27272a",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={artistName}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ fontSize: "90px", fontWeight: 900, color: theme.hex }}>
            {artistName.slice(0, 2).toUpperCase()}
          </span>
        )}
      </div>

      {/* צד ימין: פרטי השיר והאמן */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          textAlign: "right",
          maxWidth: "600px",
          gap: "18px",
        }}
      >
        <div
          style={{
            display: "flex",
            backgroundColor: `${theme.hex}26`,
            color: theme.hex,
            border: `2px solid ${theme.hex}66`,
            padding: "8px 22px",
            borderRadius: "999px",
            fontSize: "24px",
            fontWeight: 700,
          }}
        >
          {artist?.release_mode === "pre_save"
            ? "PRE-SAVE • בקרוב בחוץ"
            : "OUT NOW • האזינו עכשיו"}
        </div>

        <div
          style={{
            fontSize: "64px",
            fontWeight: 900,
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
          }}
        >
          {artistName}
        </div>

        <div
          style={{
            fontSize: "38px",
            fontWeight: 600,
            color: "#d4d4d8",
          }}
        >
          {trackTitle}
        </div>

        <div
          style={{
            marginTop: "24px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: "24px",
            fontWeight: 800,
            color: theme.hex,
          }}
        >
          <span>PULSE MUSIC</span>
        </div>
      </div>
    </div>,
    { ...size },
  );
}
