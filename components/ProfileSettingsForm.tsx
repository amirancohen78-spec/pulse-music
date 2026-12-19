"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Save } from "lucide-react";

interface ProfileSettingsProps {
  artist: {
    id: string;
    artist_name: string;
    artist_slug: string;
    cover_url: string | null;
    spotify_url: string | null;
    apple_music_url: string | null;
    youtube_url: string | null;
    youtube_music_url: string | null;
    deezer_url: string | null;
    soundcloud_url: string | null;
    tiktok_sound_url: string | null;
    hook_preview_url: string | null;
    release_mode: "pre_save" | "live";
  };
  onSaved: () => void;
}

export default function ProfileSettingsForm({
  artist,
  onSaved,
}: ProfileSettingsProps) {
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(artist.artist_name || "");
  const [slug, setSlug] = useState(artist.artist_slug || "");
  const [cover, setCover] = useState(artist.cover_url || "");
  const [spotify, setSpotify] = useState(artist.spotify_url || "");
  const [appleMusic, setAppleMusic] = useState(artist.apple_music_url || "");
  const [youtube, setYoutube] = useState(artist.youtube_url || "");
  const [youtubeMusic, setYoutubeMusic] = useState(
    artist.youtube_music_url || "",
  );
  const [deezer, setDeezer] = useState(artist.deezer_url || "");
  const [soundcloud, setSoundcloud] = useState(artist.soundcloud_url || "");
  const [tiktokSound, setTiktokSound] = useState(artist.tiktok_sound_url || "");
  const [hookUrl, setHookUrl] = useState(artist.hook_preview_url || "");
  const [releaseMode, setReleaseMode] = useState<"pre_save" | "live">(
    artist.release_mode || "live",
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const cleanSlug = slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-");

    const { error } = await supabase
      .from("artists")
      .update({
        artist_name: name.trim(),
        artist_slug: cleanSlug || artist.artist_slug,
        cover_url: cover.trim() || null,
        spotify_url: spotify.trim() || null,
        apple_music_url: appleMusic.trim() || null,
        youtube_url: youtube.trim() || null,
        youtube_music_url: youtubeMusic.trim() || null,
        deezer_url: deezer.trim() || null,
        soundcloud_url: soundcloud.trim() || null,
        tiktok_sound_url: tiktokSound.trim() || null,
        hook_preview_url: hookUrl.trim() || null,
        release_mode: releaseMode,
      })
      .eq("id", artist.id);

    setSaving(false);
    if (!error) onSaved();
  };

  const fields = [
    {
      label: "תמונת עטיפה (URL)",
      val: cover,
      set: setCover,
      ph: "https://...",
    },
    {
      label: "Spotify URL",
      val: spotify,
      set: setSpotify,
      ph: "https://spotify.com...",
    },
    {
      label: "Apple Music URL",
      val: appleMusic,
      set: setAppleMusic,
      ph: "https://apple.com...",
    },
    {
      label: "YouTube (קליפ) URL",
      val: youtube,
      set: setYoutube,
      ph: "https://youtube.com...",
    },
    {
      label: "YouTube Music URL",
      val: youtubeMusic,
      set: setYoutubeMusic,
      ph: "https://youtube.com...",
    },
    {
      label: "Deezer URL",
      val: deezer,
      set: setDeezer,
      ph: "https://deezer.com...",
    },
    {
      label: "SoundCloud URL",
      val: soundcloud,
      set: setSoundcloud,
      ph: "https://soundcloud.com...",
    },
    {
      label: "TikTok Sound URL",
      val: tiktokSound,
      set: setTiktokSound,
      ph: "https://tiktok.com...",
    },
    {
      label: "קובץ אודיו Hook (MP3 URL)",
      val: hookUrl,
      set: setHookUrl,
      ph: "https://.../hook.mp3",
    },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="p-5 rounded-2xl bg-zinc-900 border border-emerald-500/30 space-y-4"
    >
      <h2 className="text-lg font-bold text-emerald-400">
        עריכת פרטי אמן וקישורים לכל הפלטפורמות
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-zinc-400 mb-1">
            שם האמן / השיר
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">
            כתובת קישור באנגלית (Slug)
          </label>
          <input
            type="text"
            required
            dir="ltr"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
          />
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">מצב השקה</label>
          <select
            value={releaseMode}
            onChange={(e) =>
              setReleaseMode(e.target.value as "pre_save" | "live")
            }
            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
          >
            <option value="live">השיר באוויר (Live)</option>
            <option value="pre_save">לפני השקה (Pre-Save)</option>
          </select>
        </div>
        {fields.map((f) => (
          <div key={f.label}>
            <label className="block text-xs text-zinc-400 mb-1">
              {f.label}
            </label>
            <input
              type="url"
              dir="ltr"
              value={f.val}
              onChange={(e) => f.set(e.target.value)}
              placeholder={f.ph}
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
            />
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm transition cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "שומר..." : "שמור שינויים"}</span>
        </button>
      </div>
    </form>
  );
}
