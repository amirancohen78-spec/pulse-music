import { supabase } from "@/lib/supabase";
import { TrackAudioTags } from "./types";

export async function getArtistTracks(
  artistId: string,
  filters?: { instrument?: string; chord?: string },
): Promise<TrackAudioTags[]> {
  let query = supabase
    .from("tracks")
    .select("*")
    .eq("artist_id", artistId)
    .order("created_at", { ascending: false });

  if (filters?.instrument) {
    query = query.or(
      `lead_instruments.cs.{${filters.instrument}},secondary_instruments.cs.{${filters.instrument}}`,
    );
  }

  if (filters?.chord) {
    query = query.contains("chord_progression", [filters.chord]);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Failed to fetch artist tracks:", error.message);
    return [];
  }

  return (data ?? []) as TrackAudioTags[];
}
