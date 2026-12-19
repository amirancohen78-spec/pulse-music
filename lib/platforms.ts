export const INBOUND_SOURCES = [
  { id: "tiktok", label: "TikTok (סרטון)" },
  { id: "reels", label: "Instagram Reels" },
  { id: "instagram_story", label: "Instagram Story (לינק)" },
  { id: "youtube_shorts", label: "YouTube Shorts" },
  { id: "youtube", label: "YouTube (קליפ / תיאור)" },
  { id: "facebook", label: "Facebook (פוסט / מודעה)" },
  { id: "whatsapp", label: "WhatsApp (קבוצות / סטטוס)" },
  { id: "telegram", label: "Telegram (ערוץ)" },
  { id: "x_twitter", label: "X (Twitter)" },
  { id: "qr_code", label: "QR Code (הופעות / פוסטרים)" },
  { id: "bio", label: "קישור בביו (Link in Bio)" },
  { id: "other", label: "אחר / שת״פ" },
] as const;

export const OUTBOUND_PLATFORMS = [
  {
    id: "spotify",
    key: "spotify_url",
    eventType: "outbound_spotify",
    label: "האזינו עכשיו ב-Spotify",
    shortLabel: "Spotify",
    color: "bg-[#1DB954] hover:bg-[#1ed760] text-zinc-950 font-bold",
  },
  {
    id: "apple_music",
    key: "apple_music_url",
    eventType: "outbound_apple_music",
    label: "האזינו ב-Apple Music",
    shortLabel: "Apple Music",
    color: "bg-[#FA243C] hover:bg-[#ff374e] text-white font-semibold",
  },
  {
    id: "youtube",
    key: "youtube_url",
    eventType: "outbound_youtube",
    label: "צפו בקליפ ב-YouTube",
    shortLabel: "YouTube",
    color: "bg-[#FF0000] hover:bg-[#ff2222] text-white font-semibold",
  },
  {
    id: "youtube_music",
    key: "youtube_music_url",
    eventType: "outbound_youtube_music",
    label: "האזינו ב-YouTube Music",
    shortLabel: "YT Music",
    color:
      "bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-semibold",
  },
  {
    id: "deezer",
    key: "deezer_url",
    eventType: "outbound_deezer",
    label: "האזינו ב-Deezer",
    shortLabel: "Deezer",
    color: "bg-[#A238FF] hover:bg-[#b055ff] text-white font-semibold",
  },
  {
    id: "soundcloud",
    key: "soundcloud_url",
    eventType: "outbound_soundcloud",
    label: "האזינו ב-SoundCloud",
    shortLabel: "SoundCloud",
    color: "bg-[#FF5500] hover:bg-[#ff6a1f] text-white font-semibold",
  },
  {
    id: "tiktok_sound",
    key: "tiktok_sound_url",
    eventType: "outbound_tiktok_sound",
    label: "השתמשו בסאונד ב-TikTok",
    shortLabel: "TikTok Sound",
    color:
      "bg-zinc-900 hover:bg-zinc-800 border border-pink-500/40 text-pink-400 font-semibold",
  },
] as const;

export type TrackEventType =
  | "view"
  | "play_hook"
  | "fan_subscribe"
  | (typeof OUTBOUND_PLATFORMS)[number]["eventType"]
  | "outbound_other";
