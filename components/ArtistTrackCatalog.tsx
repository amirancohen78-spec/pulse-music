"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Music2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getArtistTracks } from "@/lib/tracks";
import { TrackAudioTags } from "@/lib/types";
import { ArtistTagStats } from "./ArtistTagStats";
import { ArtistTrackFilters } from "./ArtistTrackFilters";
import { TrackTagsCard } from "./TrackTagsCard";

interface ArtistTrackCatalogProps {
  artistId: string;
  artistSlug?: string;
}

export function ArtistTrackCatalog({
  artistId,
  artistSlug,
}: ArtistTrackCatalogProps) {
  const [tracks, setTracks] = useState<TrackAudioTags[]>([]);
  const [loading, setLoading] = useState(true);
  const [canEdit, setCanEdit] = useState(false);
  const [selectedInstrument, setSelectedInstrument] = useState("");
  const [selectedChord, setSelectedChord] = useState("");

  async function loadTracks() {
    const data = await getArtistTracks(artistId);
    setTracks(data);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;

    async function init() {
      const [tracksData, authRes, artistRes] = await Promise.all([
        getArtistTracks(artistId),
        supabase.auth.getUser(),
        supabase
          .from("artists")
          .select("user_id")
          .eq("id", artistId)
          .maybeSingle(),
      ]);

      if (!active) return;
      setTracks(tracksData);

      const user = authRes.data?.user;
      if (
        user &&
        (user.id === artistRes.data?.user_id ||
          user.email === "amirancohen78@gmail.com")
      ) {
        setCanEdit(true);
      }

      setLoading(false);
    }

    void init();
    return () => {
      active = false;
    };
  }, [artistId]);

  const availableInstruments = useMemo(() => {
    const set = new Set<string>();
    for (const t of tracks) {
      t.lead_instruments.forEach((i) => set.add(i));
      t.secondary_instruments.forEach((i) => set.add(i));
    }
    return Array.from(set);
  }, [tracks]);

  const availableChords = useMemo(() => {
    const set = new Set<string>();
    for (const t of tracks) {
      t.chord_progression.forEach((c) => set.add(c));
    }
    return Array.from(set);
  }, [tracks]);

  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => {
      const matchInst =
        !selectedInstrument ||
        t.lead_instruments.includes(selectedInstrument) ||
        t.secondary_instruments.includes(selectedInstrument);
      const matchChord =
        !selectedChord || t.chord_progression.includes(selectedChord);
      return matchInst && matchChord;
    });
  }, [tracks, selectedInstrument, selectedChord]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-xs text-zinc-400">
        <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
        <span>טוען תיוג אקורדים וכלי נגינה...</span>
      </div>
    );
  }

  if (tracks.length === 0) return null;

  return (
    <section dir="rtl" className="space-y-4">
      <div className="flex items-center gap-2">
        <Music2 className="h-5 w-5 text-emerald-400" />
        <h2 className="text-lg font-black text-white">
          תיוג אקורדים, קצב וכלי נגינה ({tracks.length})
        </h2>
      </div>

      <ArtistTagStats tracks={tracks} />

      <ArtistTrackFilters
        availableInstruments={availableInstruments}
        availableChords={availableChords}
        selectedInstrument={selectedInstrument}
        selectedChord={selectedChord}
        onSelectInstrument={setSelectedInstrument}
        onSelectChord={setSelectedChord}
      />

      <div className="space-y-4">
        {filteredTracks.map((track) => (
          <TrackTagsCard
            key={track.id}
            track={track}
            canEdit={canEdit}
            artistSlug={artistSlug}
            onVerified={() => void loadTracks()}
          />
        ))}
      </div>
    </section>
  );
}
