import { ImageResponse } from "next/og";
import { supabase } from "../../../../lib/supabase";
import { getArtistTheme } from "../../../../lib/themes";

export const runtime = "edge";
export const alt = "Pulse Music Track Preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function fixHebrew(text: string): string {
  if (!/[\u0590-\u05FF]/.test(text)) return text;
  return text
    .split(" ")
    .reverse()
    .map((word) =>
      /[\u0590-\u05FF]/.test(word) ? word.split("").reverse().join("") : word,
    )
    .join(" ");
}

export default async function TrackOgImage({
  params,
}: {
  params: Promise<{ artist_slug: string; track_id: string }>;
}) {
  const { artist_slug, track_id } = await params;
  const cleanSlug = decodeURIComponent(artist_slug).trim().toLowerCase();

  const [{ data: track }, { data: artist }] = await Promise.all([
    supabase
      .from("artist_tracks")
      .select("title, cover_url, lyricist, composer")
      .eq("id", track_id)
      .maybeSingle(),
    supabase
      .from("artists")
      .select("artist_name, cover_url, theme_color")
      .ilike("artist_slug", cleanSlug)
      .maybeSingle(),
  ]);

  const artistName = artist?.artist_name || cleanSlug;
  const trackTitle = track?.title || "הסינגל החדש";
  const coverUrl = track?.cover_url || artist?.cover_url || null;
  const theme = getArtistTheme(artist?.theme_color);

  const credits = [
    track?.lyricist ? `מילים: ${track.lyricist}` : null,
    track?.composer ? `לחן: ${track.composer}` : null,
  ]
    .filter(Boolean)
    .join("  •  ");

  const bars = [
    28, 48, 36, 72, 92, 60, 44, 84, 98, 66, 40, 76, 88, 52, 34, 80, 94, 58, 42,
    70, 62, 38, 86, 74, 46, 30,
  ];

  return new ImageResponse(
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "56px",
        background: `radial-gradient(circle at 80% 20%, ${theme.hex}35 0%, #09090b 65%)`,
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          width: "390px",
          height: "390px",
          borderRadius: "40px",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: `4px solid ${theme.hex}`,
          backgroundColor: "#18181b",
          boxShadow: "0 25px 60px rgba(0,0,0,0.7)",
          flexShrink: 0,
        }}
      >
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={trackTitle}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <div style={{ fontSize: "96px", fontWeight: 900, color: theme.hex }}>
            ♪
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          justifyContent: "space-between",
          height: "390px",
          flex: 1,
          paddingLeft: "48px",
          textAlign: "right",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "10px 22px",
            borderRadius: "999px",
            backgroundColor: `${theme.hex}25`,
            border: `2px solid ${theme.hex}66`,
            color: theme.hex,
            fontSize: "22px",
            fontWeight: 800,
          }}
        >
          <span>PULSE MUSIC • {fixHebrew("האזנה, מילים ואקורדים")}</span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "12px",
          }}
        >
          <div style={{ fontSize: "58px", fontWeight: 900, lineHeight: 1.15 }}>
            {fixHebrew(trackTitle)}
          </div>
          <div style={{ fontSize: "34px", fontWeight: 700, color: theme.hex }}>
            {fixHebrew(artistName)}
          </div>
          {credits && (
            <div
              style={{ fontSize: "22px", color: "#a1a1aa", marginTop: "4px" }}
            >
              {fixHebrew(credits)}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: "8px",
            height: "64px",
          }}
        >
          {bars.map((h, i) => (
            <div
              key={i}
              style={{
                width: "12px",
                height: `${Math.round((h / 100) * 64)}px`,
                borderRadius: "999px",
                backgroundColor: i % 3 === 0 ? theme.hex : "#52525b",
              }}
            />
          ))}
        </div>
      </div>
    </div>,
    { ...size },
  );
}
