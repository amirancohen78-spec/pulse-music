import type { MetadataRoute } from "next";
import { supabase } from "../lib/supabase";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://vercel.app";

  const { data: artists } = await supabase
    .from("artists")
    .select("artist_slug, created_at");

  const artistRoutes: MetadataRoute.Sitemap = (artists || []).map(
    (artist: { artist_slug: string; created_at: string | null }) => ({
      url: `${baseUrl}/${artist.artist_slug}`,
      lastModified: artist.created_at
        ? new Date(artist.created_at)
        : new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    })
  );

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...artistRoutes,
  ];
}
