"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Save, Upload, Loader2, Plus, Trash2 } from "lucide-react";
import { ARTIST_THEMES, ThemeKey } from "@/lib/themes";

interface ShowItem {
  id: string;
  date: string;
  venue: string;
  city: string;
  ticketUrl?: string;
  status?: "available" | "low_tickets" | "sold_out" | "free";
  priceLabel?: string;
}

interface PressPhotoItem {
  id: string;
  url: string;
  caption?: string;
}

interface ProfileSettingsProps {
  artist: {
    id: string;
    artist_name: string;
    artist_slug: string;
    cover_url: string | null;
    banner_url?: string | null;
    spotify_url: string | null;
    apple_music_url: string | null;
    youtube_url: string | null;
    youtube_music_url: string | null;
    deezer_url: string | null;
    soundcloud_url: string | null;
    tiktok_sound_url: string | null;
    hook_preview_url: string | null;
    release_mode: "pre_save" | "live";
    presave_track_title?: string | null;
    presave_release_date?: string | null;
    epk_genre?: string | null;
    epk_location?: string | null;
    epk_bio?: string | null;
    epk_highlights?: string[] | null;
    epk_photos?: PressPhotoItem[] | null;
    booking_email?: string | null;
    booking_phone?: string | null;
    tour_shows?: ShowItem[] | null;
    lyrics_track_title?: string | null;
    lyrics_text?: string | null;
    whatsapp_phone?: string | null;
    whatsapp_community_url?: string | null;
    theme_color?: string | null;
  };
  onSaved: () => void;
}

export default function ProfileSettingsForm({
  artist,
  onSaved,
}: ProfileSettingsProps) {
  const [saving, setSaving] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<
    "general" | "launch" | "tour" | "epk"
  >("general");

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const [name, setName] = useState(artist.artist_name || "");
  const [slug, setSlug] = useState(artist.artist_slug || "");
  const [cover, setCover] = useState(artist.cover_url || "");
  const [banner, setBanner] = useState(artist.banner_url || "");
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
  const [themeColor, setThemeColor] = useState<ThemeKey>(
    (artist.theme_color as ThemeKey) || "emerald",
  );

  // שדות Pre-Save
  const [presaveTitle, setPresaveTitle] = useState(
    artist.presave_track_title || "",
  );
  const [presaveDate, setPresaveDate] = useState(
    artist.presave_release_date ? artist.presave_release_date.slice(0, 16) : "",
  );

  // שדות EPK ויח״צ
  const [epkGenre, setEpkGenre] = useState(artist.epk_genre || "");
  const [epkLocation, setEpkLocation] = useState(artist.epk_location || "");
  const [epkBio, setEpkBio] = useState(artist.epk_bio || "");
  const [epkHighlightsText, setEpkHighlightsText] = useState(
    (artist.epk_highlights || []).join("\n"),
  );
  const [bookingEmail, setBookingEmail] = useState(artist.booking_email || "");
  const [bookingPhone, setBookingPhone] = useState(artist.booking_phone || "");
  const [importingSpotify, setImportingSpotify] = useState(false);

  // שדות הופעות
  const [shows, setShows] = useState<ShowItem[]>(artist.tour_shows || []);

  // שדות מילים וסטורי
  const [lyricsTitle, setLyricsTitle] = useState(
    artist.lyrics_track_title || "",
  );
  const [lyricsText, setLyricsText] = useState(artist.lyrics_text || "");

  // שדות וואטסאפ
  const [waPhone, setWaPhone] = useState(artist.whatsapp_phone || "");
  const [waCommunity, setWaCommunity] = useState(
    artist.whatsapp_community_url || "",
  );

  const handleImageUpload = async (file: File, type: "cover" | "banner") => {
    if (type === "cover") setUploadingCover(true);
    else setUploadingBanner(true);

    const ext = file.name.split(".").pop() || "jpg";
    const filePath = `${artist.id}/${type}_${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from("sketches")
      .upload(filePath, file, { upsert: true });

    if (error) {
      alert("שגיאה בהעלאת התמונה: " + error.message);
    } else {
      const { data } = supabase.storage.from("sketches").getPublicUrl(filePath);
      if (type === "cover") setCover(data.publicUrl);
      else setBanner(data.publicUrl);
    }

    if (type === "cover") setUploadingCover(false);
    else setUploadingBanner(false);
  };

  const addShow = () => {
    setShows((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        date: "2027-02-14T21:30",
        venue: "",
        city: "",
        ticketUrl: "",
        status: "available",
        priceLabel: "",
      },
    ]);
  };

  const updateShow = (id: string, field: keyof ShowItem, value: string) => {
    setShows((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    );
  };

  const removeShow = (id: string) => {
    setShows((prev) => prev.filter((s) => s.id !== id));
  };
  const handleSpotifyImport = async () => {
    if (!spotify.trim()) {
      alert("קודם הדבק קישור של שיר או אמן בשדה Spotify URL");
      return;
    }
    setImportingSpotify(true);
    try {
      const res = await fetch("/api/spotify-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: spotify }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "שגיאה בשאיבה מספוטיפיי");
      } else {
        if (data.title && !presaveTitle) setPresaveTitle(data.title);
        if (data.title && !name) setName(data.title);
        if (data.thumbnail_url) setCover(data.thumbnail_url);
        alert(`נשאב בהצלחה: ${data.title} 🎉`);
      }
    } catch {
      alert("שגיאה בחיבור לשרת");
    } finally {
      setImportingSpotify(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const cleanSlug = slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-");

    const parsedHighlights = epkHighlightsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const validShows = shows.filter((s) => s.venue.trim() && s.city.trim());

    const { error } = await supabase
      .from("artists")
      .update({
        artist_name: name.trim(),
        artist_slug: cleanSlug || artist.artist_slug,
        cover_url: cover.trim() || null,
        banner_url: banner.trim() || null,
        spotify_url: spotify.trim() || null,
        apple_music_url: appleMusic.trim() || null,
        youtube_url: youtube.trim() || null,
        youtube_music_url: youtubeMusic.trim() || null,
        deezer_url: deezer.trim() || null,
        soundcloud_url: soundcloud.trim() || null,
        tiktok_sound_url: tiktokSound.trim() || null,
        hook_preview_url: hookUrl.trim() || null,
        release_mode: releaseMode,
        presave_track_title: presaveTitle.trim() || null,
        presave_release_date: presaveDate
          ? new Date(presaveDate).toISOString()
          : null,
        epk_genre: epkGenre.trim() || null,
        epk_location: epkLocation.trim() || null,
        epk_bio: epkBio.trim() || null,
        epk_highlights: parsedHighlights,
        booking_email: bookingEmail.trim() || null,
        booking_phone: bookingPhone.trim() || null,
        tour_shows: validShows,
        lyrics_track_title: lyricsTitle.trim() || null,
        lyrics_text: lyricsText.trim() || null,
        whatsapp_phone: waPhone.trim() || null,
        whatsapp_community_url: waCommunity.trim() || null,
        theme_color: themeColor,
      })
      .eq("id", artist.id);

    setSaving(false);
    if (error) {
      alert("שגיאה בשמירה: " + error.message);
    } else {
      onSaved();
    }
  };

  const fields = [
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
      className="xl:col-span-2 p-5 pb-24 rounded-2xl bg-zinc-900 border border-emerald-500/30 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-emerald-400">
          עריכת פרטי אמן, תמונות וקישורים
        </h2>
        <button
          type="submit"
          disabled={saving || uploadingCover || uploadingBanner}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs transition cursor-pointer disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "שומר..." : "שמור שינויים"}</span>
        </button>
      </div>

      {/* סרגל 4 תתי-לשוניות פנימיות */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-zinc-950 border border-zinc-800">
        {[
          { key: "general", label: "🎨 כללי, עיצוב ומדיות" },
          { key: "launch", label: "⏳ השקה, מילים ווואטסאפ" },
          { key: "tour", label: "🎤 לוח הופעות" },
          { key: "epk", label: "📰 תיק עיתונות (EPK)" },
        ].map((tab) => {
          const isActive = activeSubTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() =>
                setActiveSubTab(
                  tab.key as "general" | "launch" | "tour" | "epk",
                )
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex-1 sm:flex-none text-center ${
                isActive
                  ? "bg-emerald-500 text-zinc-950 shadow-md"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* תת-לשונית 1: כללי, עיצוב ומדיות */}
      <div className={activeSubTab === "general" ? "space-y-6" : "hidden"}>
        <div className="p-3.5 rounded-2xl bg-[#1DB954]/10 border border-[#1DB954]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs">
            <span className="font-bold text-[#1DB954] block">
              ⚡ מילוי אוטומטי מ-Spotify
            </span>
            <span className="text-zinc-400">
              הדבק למטה קישור בשדה Spotify URL ולחץ לשאיבת תמונה ושם שיר
            </span>
          </div>
          <button
            type="button"
            disabled={importingSpotify}
            onClick={handleSpotifyImport}
            className="px-4 py-2 rounded-xl bg-[#1DB954] hover:bg-[#1ed760] text-zinc-950 font-bold text-xs shrink-0 transition cursor-pointer disabled:opacity-50"
          >
            {importingSpotify ? "שואב פרטים..." : "שאב פרטים עכשיו"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-zinc-300">
              תמונת אמן / פרופיל
            </label>
            <div className="flex items-center gap-3">
              {cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cover}
                  alt="Artist"
                  className="w-14 h-14 rounded-xl object-cover border border-zinc-700"
                />
              )}
              <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-dashed border-emerald-500/40 text-xs text-emerald-300 cursor-pointer transition">
                {uploadingCover ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>
                  {uploadingCover ? "מעלה תמונה..." : "העלה תמונת אמן"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    e.target.files?.[0] &&
                    handleImageUpload(e.target.files[0], "cover")
                  }
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-zinc-300">
              תמונת רקע משתקפת (Banner)
            </label>
            <div className="flex items-center gap-3">
              {banner && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={banner}
                  alt="Banner"
                  className="w-20 h-14 rounded-xl object-cover border border-zinc-700"
                />
              )}
              <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-dashed border-purple-500/40 text-xs text-purple-300 cursor-pointer transition">
                {uploadingBanner ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>
                  {uploadingBanner ? "מעלה רקע..." : "העלה תמונת רקע"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    e.target.files?.[0] &&
                    handleImageUpload(e.target.files[0], "banner")
                  }
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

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
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">
              צבע ערכת נושא לעמוד האמן
            </label>
            <div className="flex flex-wrap gap-2">
              {Object.values(ARTIST_THEMES).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setThemeColor(t.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
                    themeColor === t.key
                      ? "border-white bg-zinc-800 text-white scale-105"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: t.hex }}
                  />
                  <span>{t.label.split(" ")[0]}</span>
                </button>
              ))}
            </div>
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
      </div>
      {/* תת-לשונית 2: השקה, Pre-Save, מילים ווואטסאפ */}
      <div className={activeSubTab === "launch" ? "space-y-6" : "hidden"}>
        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
          <h3 className="text-sm font-bold text-emerald-400">
            ⏳ קמפיין Pre-Save וספירה לאחור
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                שם הסינגל להשקה
              </label>
              <input
                type="text"
                value={presaveTitle}
                onChange={(e) => setPresaveTitle(e.target.value)}
                placeholder="לדוגמה: כל הלילה"
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                תאריך ושעת שחרור
              </label>
              <input
                type="datetime-local"
                dir="ltr"
                value={presaveDate}
                onChange={(e) => setPresaveDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white text-left"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
            <h3 className="text-sm font-bold text-pink-400">
              💬 מילות שיר לכרטיס סטורי
            </h3>
            <input
              type="text"
              placeholder="שם השיר"
              value={lyricsTitle}
              onChange={(e) => setLyricsTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white"
            />
            <textarea
              rows={4}
              placeholder="הדבק כאן את מילות השיר (כל שורה בשורה נפרדת)..."
              value={lyricsText}
              onChange={(e) => setLyricsText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white"
            />
          </div>

          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
            <h3 className="text-sm font-bold text-[#25D366]">
              📱 כפתור וואטסאפ מהיר למעריצים
            </h3>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                מספר וואטסאפ (פורמט בינלאומי ללא +)
              </label>
              <input
                type="text"
                dir="ltr"
                placeholder="972501234567"
                value={waPhone}
                onChange={(e) => setWaPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white text-left"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                קישור לקבוצת/ערוץ וואטסאפ VIP (אופציונלי)
              </label>
              <input
                type="url"
                dir="ltr"
                placeholder="https://whatsapp.com..."
                value={waCommunity}
                onChange={(e) => setWaCommunity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white text-left"
              />
            </div>
          </div>
        </div>
      </div>

      {/* תת-לשונית 3: לוח הופעות וכרטיסים */}
      <div className={activeSubTab === "tour" ? "space-y-6" : "hidden"}>
        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-amber-400">
              🎤 לוח הופעות וכרטיסים
            </h3>
            <button
              type="button"
              onClick={addShow}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>הוסף הופעה</span>
            </button>
          </div>

          {shows.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4 text-center">
              עדיין לא הוזנו הופעות. לחץ על &quot;+ הוסף הופעה&quot; כדי לפרסם
              מועד חדש בעמוד האמן.
            </p>
          ) : (
            shows.map((show) => (
              <div
                key={show.id}
                className="grid grid-cols-1 sm:grid-cols-5 gap-2 p-3 rounded-xl bg-zinc-900 border border-zinc-800"
              >
                <input
                  type="datetime-local"
                  dir="ltr"
                  value={show.date.slice(0, 16)}
                  onChange={(e) => updateShow(show.id, "date", e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="מקום (למשל בארבי)"
                  value={show.venue}
                  onChange={(e) => updateShow(show.id, "venue", e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="עיר"
                  value={show.city}
                  onChange={(e) => updateShow(show.id, "city", e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <input
                  type="url"
                  dir="ltr"
                  placeholder="קישור לכרטיסים"
                  value={show.ticketUrl || ""}
                  onChange={(e) =>
                    updateShow(show.id, "ticketUrl", e.target.value)
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white text-left"
                />
                <div className="flex gap-1.5">
                  <select
                    value={show.status || "available"}
                    onChange={(e) =>
                      updateShow(show.id, "status", e.target.value)
                    }
                    className="flex-1 px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                  >
                    <option value="available">זמין</option>
                    <option value="low_tickets">כרטיסים אחרונים</option>
                    <option value="free">חינם</option>
                    <option value="sold_out">Sold Out</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeShow(show.id)}
                    className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      {/* תת-לשונית 4: תיק עיתונות דיגיטלי (EPK) */}
      <div className={activeSubTab === "epk" ? "space-y-6" : "hidden"}>
        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
          <h3 className="text-sm font-bold text-purple-400">
            📰 תיק עיתונות דיגיטלי (EPK)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                ז׳אנר מוזיקלי
              </label>
              <input
                type="text"
                value={epkGenre}
                onChange={(e) => setEpkGenre(e.target.value)}
                placeholder="פופ ישראלי / רוק / אלקטרוני"
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                עיר / מדינה
              </label>
              <input
                type="text"
                value={epkLocation}
                onChange={(e) => setEpkLocation(e.target.value)}
                placeholder="תל אביב, ישראל"
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                מייל ליח״צ ובוקינג
              </label>
              <input
                type="email"
                dir="ltr"
                value={bookingEmail}
                onChange={(e) => setBookingEmail(e.target.value)}
                placeholder="booking@artist.com"
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white text-left"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                טלפון לתיאום ראיונות/הופעות
              </label>
              <input
                type="tel"
                dir="ltr"
                value={bookingPhone}
                onChange={(e) => setBookingPhone(e.target.value)}
                placeholder="050-0000000"
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white text-left"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              ביוגרפיה קצרה (קומוניקט לרדיו)
            </label>
            <textarea
              rows={3}
              value={epkBio}
              onChange={(e) => setEpkBio(e.target.value)}
              placeholder="טקסט קצר שאנשי רדיו ועיתונאים יכולים להעתיק בלחיצה..."
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              נקודות בולטות / הישגים (שורה לכל נקודה)
            </label>
            <textarea
              rows={2}
              value={epkHighlightsText}
              onChange={(e) => setEpkHighlightsText(e.target.value)}
              placeholder={"מעל 100,000 האזנות בספוטיפיי\nהשמעות ברדיו האזורי"}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving || uploadingCover || uploadingBanner}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm transition cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "שומר..." : "שמור את כל השינויים"}</span>
        </button>
      </div>
    </form>
  );
}
