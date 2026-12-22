import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ArtistHub, { ArtistData } from "@/components/ArtistHub";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ artist_slug: string }>;
}): Promise<Metadata> {
  const { artist_slug } = await params;
  const { data: artist } = await supabase
    .from("artists")
    .select("artist_name, cover_url")
    .eq("artist_slug", artist_slug)
    .single();

  if (!artist) {
    return { title: "Pulse Music" };
  }

  return {
    title: `${artist.artist_name} | האזנה והרשמה לעדכונים - Pulse Music`,
    description: `האזינו לשירים החדשים של ${artist.artist_name} ב-Spotify, Apple Music ו-YouTube, והצטרפו למועדון המעריצים.`,
    openGraph: {
      title: `${artist.artist_name} - Pulse Music`,
      description: `האזינו לסינגל החדש של ${artist.artist_name} בכל הפלטפורמות.`,
      images: artist.cover_url ? [artist.cover_url] : [],
    },
  };
}

interface ArtistPageProps {
  params: Promise<{ artist_slug: string }>;
  searchParams: Promise<{ c?: string; code?: string }>;
}

export default async function ArtistPage({
  params,
  searchParams,
}: ArtistPageProps) {
  const { artist_slug } = await params;
  const resolvedSearchParams = await searchParams;
  const campaignCode = resolvedSearchParams.c || resolvedSearchParams.code;

  const { data: artist, error } = await supabase
    .from("artists")
    .select("*")
    .eq("artist_slug", artist_slug)
    .single();

  if (error || !artist) {
    notFound();
  }

  return (
    <ArtistHub artist={artist as ArtistData} campaignCode={campaignCode} />
  );
}
