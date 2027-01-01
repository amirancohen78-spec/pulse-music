export type TagSource = "ai_generated" | "human_verified" | "hybrid";

export interface TrackSectionTag {
  name: string;
  chords: string[];
  leadInstruments: string[];
  secondaryInstruments: string[];
}

export interface TrackAudioTags {
  id: string;
  artist_id: string;
  title: string;
  bpm: number | null;
  musical_key: string | null;
  time_signature: string;
  lead_instruments: string[];
  secondary_instruments: string[];
  chord_progression: string[];
  sections: TrackSectionTag[];
  tag_source: TagSource;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpsertTrackTagsInput {
  artistId: string;
  title: string;
  bpm?: number | null;
  musicalKey?: string | null;
  timeSignature?: string;
  leadInstruments: string[];
  secondaryInstruments: string[];
  chordProgression: string[];
  sections: TrackSectionTag[];
  tagSource?: TagSource;
  isVerified?: boolean;
}
