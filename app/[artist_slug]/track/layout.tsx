import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ artist_slug: string; track_id: string }>;
}): Promise<Metadata> {
  const { artist_slug, track_id } = await params;
  const cleanSlug = decodeURIComponent(artist_slug).trim().toLowerCase();

  const [{ data: track }, { data: artist }] = await Promise.all([
    supabase
      .from("artist_tracks")
      .select("title, story_and_press, lyricist, composer")
      .eq("id", track_id)
      .maybeSingle(),
    supabase
      .from("artists")
      .select("artist_name")
      .ilike("artist_slug", cleanSlug)
      .maybeSingle(),
  ]);

  const artistName = artist?.artist_name || cleanSlug;
  const trackTitle = track?.title || "הסינגל החדש";
  const title = `${trackTitle} - ${artistName} | האזנה, מילים ואקורדים`;
  const description =
    track?.story_and_press ||
    `האזינו ל-${trackTitle} של ${artistName}, קראו את המילים, האקורדים והקרדיטים המלאים בעמוד הרשמי.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "music.song",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default function TrackLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
