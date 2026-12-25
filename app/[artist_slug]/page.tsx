import { supabase } from "@/lib/supabase";
import { ListenerLanding } from "@/components/ListenerLanding";
import HookPlayer from "@/components/HookPlayer";
import { ArtistMarketingTabs } from "@/components/ArtistMarketingTabs";
import { getArtistTheme } from "@/lib/themes";
import type { Metadata } from "next";
import { FanWall } from "@/components/FanWall";
import { FanLeaderboard } from "@/components/FanLeaderboard";
import { AppInstallPrompt } from "@/components/AppInstallPrompt";
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ artist_slug: string }>;
}): Promise<Metadata> {
  const { artist_slug } = await params;
  const cleanSlug = decodeURIComponent(artist_slug).trim().toLowerCase();

  const { data: artist } = await supabase
    .from("artists")
    .select("artist_name, presave_track_title, epk_bio, release_mode")
    .ilike("artist_slug", cleanSlug)
    .maybeSingle();

  const name = artist?.artist_name || cleanSlug;
  const track = artist?.presave_track_title || "הסינגל החדש";
  const statusText =
    artist?.release_mode === "pre_save"
      ? "שמרו מראש (Pre-Save) עכשיו"
      : "האזינו עכשיו בכל הפלטפורמות";

  const title = `${name} - ${track} | Pulse Music`;
  const description =
    artist?.epk_bio || `${statusText} ל-${track} של ${name} בעמוד הרשמי.`;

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

export default async function ArtistLandingPage({
  params,
  searchParams,
}: {
  params: Promise<{ artist_slug: string }>;
  searchParams: Promise<{ src?: string; ref?: string }>;
}) {
  const { artist_slug } = await params;
  const resolvedSearch = await searchParams;
  const cleanSlug = decodeURIComponent(artist_slug).trim().toLowerCase();

  // 1. שליפת פרופיל קיים
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .ilike("artist_slug", cleanSlug)
    .maybeSingle();

  // 2. שליפת נתוני האמן המלאים מטבלת artists (לפי slug או לפי user_id כגיבוי)
  let { data: artistRecord } = await supabase
    .from("artists")
    .select("*")
    .ilike("artist_slug", cleanSlug)
    .maybeSingle();

  if (!artistRecord && profile?.id) {
    const { data: byUserId } = await supabase
      .from("artists")
      .select("*")
      .eq("user_id", profile.id)
      .maybeSingle();
    artistRecord = byUserId;
  }

  const artistName =
    artistRecord?.artist_name || profile?.full_name || cleanSlug;
  const artistBio = artistRecord?.epk_bio || profile?.bio || "";
  const coverUrl = artistRecord?.cover_url || null;
  const socials = (profile?.social_links as Record<string, string>) || {};

  // ערכת נושא דינמית לפי הבחירה בדשבורד
  const theme = getArtistTheme(artistRecord?.theme_color);

  // 3. שליפת הקמפיין האחרון והשירים של האמן מתוך track_variants
  const { data: campaign } = profile?.id
    ? await supabase
        .from("campaigns")
        .select("*")
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  const { data: variants } = campaign?.id
    ? await supabase
        .from("track_variants")
        .select("*")
        .eq("campaign_id", campaign.id)
        .order("variant_index", { ascending: true })
    : { data: [] };

  return (
    <div
      dir="rtl"
      style={{ background: theme.radialCss }}
      className="min-h-screen text-white pb-28"
    >
      {/* כותרת אמן ותמונת פרופיל */}
      <section className="mx-auto max-w-xl space-y-4 px-6 pt-10 pb-4 text-center">
        {/* תגית בדיקה זמנית */}

        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={artistName}
            className={`mx-auto h-24 w-24 rounded-3xl object-cover shadow-2xl ring-2 ${theme.ringColor}`}
          />
        ) : (
          <div
            style={{ backgroundColor: theme.hex }}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl text-2xl font-extrabold text-zinc-950 shadow-lg"
          >
            {artistName.slice(0, 2).toUpperCase()}
          </div>
        )}

        <h1 className="text-3xl font-extrabold tracking-tight">{artistName}</h1>

        {artistBio && (
          <p className="mx-auto max-w-md text-sm text-zinc-300 leading-relaxed">
            {artistBio}
          </p>
        )}

        {/* קישורים מהירים לרשתות */}
        <div className="flex flex-wrap justify-center gap-2 pt-2 text-xs">
          {(artistRecord?.spotify_url || socials.spotify) && (
            <a
              href={artistRecord?.spotify_url || socials.spotify}
              target="_blank"
              rel="noreferrer"
              style={{ backgroundColor: theme.hex }}
              className="rounded-full px-4 py-1.5 font-bold text-zinc-950 shadow transition hover:opacity-90"
            >
              Spotify
            </a>
          )}
          {(artistRecord?.apple_music_url || socials.apple) && (
            <a
              href={artistRecord?.apple_music_url || socials.apple}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3.5 py-1.5 font-medium text-white hover:border-zinc-500"
            >
              Apple Music
            </a>
          )}
          {(artistRecord?.youtube_url || socials.youtube) && (
            <a
              href={artistRecord?.youtube_url || socials.youtube}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3.5 py-1.5 font-medium text-white hover:border-zinc-500"
            >
              YouTube
            </a>
          )}
          {socials.instagram && (
            <a
              href={socials.instagram}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3.5 py-1.5 font-medium text-white hover:border-zinc-500"
            >
              Instagram
            </a>
          )}
          {socials.tiktok && (
            <a
              href={socials.tiktok}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3.5 py-1.5 font-medium text-white hover:border-zinc-500"
            >
              TikTok
            </a>
          )}
        </div>

        {/* נגן גלי קול (36 עמודות) בצבע ערכת הנושא */}
        {artistRecord?.hook_preview_url && (
          <div className="pt-3 text-right">
            <HookPlayer
              audioUrl={artistRecord.hook_preview_url}
              trackTitle={
                artistRecord.presave_track_title || "האזנת הצצה • Hook"
              }
              accentColor={theme.hex}
            />
          </div>
        )}
      </section>

      {/* כל 5 הפיצ'רים השיווקיים בלשוניות נקיות + כפתור וואטסאפ */}
      {artistRecord && (
        <div className="px-4">
          <ArtistMarketingTabs artist={artistRecord} />
        </div>
      )}
      {artistRecord && (
        <div className="px-4 mt-6">
          <FanWall
            artistId={artistRecord.id}
            artistName={artistName}
            accentHex={theme.hex}
            isAdminMode={false}
          />
        </div>
      )}
      {/* כל 5 הפיצ'רים השיווקיים בלשוניות נקיות + כפתור וואטסאפ */}
      {artistRecord && (
        <div className="px-4">
          <ArtistMarketingTabs artist={artistRecord} />
        </div>
      )}

      {/* --- הדבק את זה מיד כאן --- */}
      {artistRecord && (
        <div className="px-4 mt-6">
          <FanWall
            artistId={artistRecord.id}
            artistName={artistName}
            accentHex={theme.hex}
            isAdminMode={false}
          />
        </div>
      )}

      {/* מערכת הצבעת הקהל (אם קיימת) */}
      {campaign && variants && variants.length > 0 && (
        <div className="mt-6">
          <ListenerLanding
            campaign={campaign}
            variants={variants}
            rawSource={resolvedSearch.src ?? null}
            refBy={resolvedSearch.ref ?? null}
          />
        </div>
      )}
      {artistRecord && (
        <div className="px-4 mt-6 space-y-6">
          <FanWall
            artistId={artistRecord.id}
            artistName={artistName}
            accentHex={theme.hex}
            isAdminMode={false}
          />
          <FanLeaderboard
            artistId={artistRecord.id}
            artistName={artistName}
            accentHex={theme.hex}
          />
          <div className="px-4 mt-6">
            <AppInstallPrompt accentHex={theme.hex} />
          </div>
          ;
          <AppInstallPrompt accentHex={theme.hex} />
        </div>
      )}
    </div>
  );
}
