import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ArtistHub, { ArtistData } from "@/components/ArtistHub";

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
