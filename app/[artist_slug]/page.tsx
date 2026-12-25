import { supabase } from "@/lib/supabase";
import { ListenerLanding } from "@/components/ListenerLanding";
import { PreSaveCampaign } from "@/components/PreSaveCampaign"; // עדכן את הנתיב לפי התיקייה שלך

// בתוך הקומפוננטה שלך:
<PreSaveCampaign
  artistName="שם האמן"
  trackTitle="שם הסינגל החדש"
  coverUrl="https://unsplash.com"
  releaseDate="2026-12-31T20:00:00"
  spotifyPreSaveUrl="https://distrokid.com..."
  appleMusicPreSaveUrl="https://apple.com..."
  onTrackEvent={(eventName, metadata) => {
    // כאן מחברים לשליחת אירוע לטבלת האנליטיקה שלך ב-Supabase
    console.log("Tracked event:", eventName, metadata);
  }}
  onFanSubscribe={async (contact, type) => {
    // כאן שומרים את הליד (וואטסאפ/מייל) בטבלת המעריצים שלך ב-Supabase
    console.log("New fan:", contact, type);
  }}
/>;

export const dynamic = "force-dynamic";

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

  // 1. חיפוש האמן בטבלת profiles
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .ilike("artist_slug", cleanSlug)
    .maybeSingle();

  // 2. גיבוי: חיפוש בטבלת artists הישנה
  const { data: legacyArtist } = !profile
    ? await supabase
        .from("artists")
        .select("*")
        .ilike("artist_slug", cleanSlug)
        .maybeSingle()
    : { data: null };

  const artistName =
    profile?.full_name || legacyArtist?.artist_name || cleanSlug;
  const artistBio = profile?.bio || legacyArtist?.bio || "";
  const socials = (profile?.social_links as Record<string, string>) || {};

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

  const theme = campaign?.landing_theme || "modern";
  const themeClasses =
    theme === "dark"
      ? "bg-zinc-950 text-white"
      : theme === "warm"
        ? "bg-amber-50/60 text-stone-900"
        : "bg-white text-neutral-900";

  return (
    <div dir="rtl" className={`min-h-screen ${themeClasses}`}>
      <section className="mx-auto max-w-xl space-y-4 px-6 pt-10 pb-4 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-indigo-600 text-2xl font-bold text-white shadow-md">
          {artistName.slice(0, 2).toUpperCase()}
        </div>

        <h1 className="text-3xl font-extrabold">{artistName}</h1>

        {artistBio && (
          <p className="mx-auto max-w-md text-sm opacity-80">{artistBio}</p>
        )}

        <div className="flex flex-wrap justify-center gap-2 pt-2 text-xs">
          {socials.spotify && (
            <a
              href={socials.spotify}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-emerald-600 px-3.5 py-1.5 font-medium text-white"
            >
              Spotify
            </a>
          )}
          {socials.instagram && (
            <a
              href={socials.instagram}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border px-3.5 py-1.5 font-medium"
            >
              Instagram
            </a>
          )}
          {socials.tiktok && (
            <a
              href={socials.tiktok}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border px-3.5 py-1.5 font-medium"
            >
              TikTok
            </a>
          )}
          {socials.youtube && (
            <a
              href={socials.youtube}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border px-3.5 py-1.5 font-medium"
            >
              YouTube
            </a>
          )}
        </div>
      </section>

      {campaign && variants && variants.length > 0 ? (
        <ListenerLanding
          campaign={campaign}
          variants={variants}
          rawSource={resolvedSearch.src ?? null}
          refBy={resolvedSearch.ref ?? null}
        />
      ) : (
        <section className="mx-auto max-w-xl p-6 text-center text-sm opacity-70">
          עדיין לא פורסמו שירים בדף האמן הזה. היכנס ל<strong>סטודיו</strong> כדי
          להעלות 4 שירים.
        </section>
      )}
    </div>
  );
}
