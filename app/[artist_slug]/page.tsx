import { supabase } from "@/lib/supabase";
import { getArtistTheme } from "@/lib/themes";
import type { Metadata } from "next";
import { ArtistPublicExperience } from "@/components/ArtistPublicExperience";
import DemoFeedbackPlayer from "@/components/DemoFeedbackPlayer";
import LiveGigMode from "@/components/LiveGigMode";
import ArtistVault from "@/components/ArtistVault";
import PremiereParty from "@/components/PremiereParty";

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

  if (!artistRecord) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-6 text-center"
      >
        <p className="text-zinc-400">עמוד האמן לא נמצא.</p>
      </div>
    );
  }

  const artistName =
    artistRecord.artist_name || profile?.full_name || cleanSlug;
  const artistBio = artistRecord.epk_bio || profile?.bio || "";
  const coverUrl = artistRecord.cover_url || null;
  const socials = (profile?.social_links as Record<string, string>) || {};
  const theme = getArtistTheme(artistRecord.theme_color);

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
    <div className="bg-zinc-950">
      <ArtistPublicExperience
        artistRecord={artistRecord}
        artistName={artistName}
        artistBio={artistBio}
        coverUrl={coverUrl}
        socials={socials}
        theme={theme}
        campaign={campaign}
        variants={variants || []}
        rawSource={resolvedSearch.src ?? null}
        refBy={resolvedSearch.ref ?? null}
      />
      <div className="max-w-3xl mx-auto px-4 pb-12">
        <PremiereParty
          artistSlug={cleanSlug}
          artistUserId={artistRecord.user_id || profile?.id}
        />
        <LiveGigMode
          artistSlug={cleanSlug}
          artistUserId={artistRecord.user_id || profile?.id}
          existingSongs={(variants || [])
            .map((v: { title?: string }) => v.title || "")
            .filter(Boolean)}
        />
        <ArtistVault
          artistSlug={cleanSlug}
          artistUserId={artistRecord.user_id || profile?.id}
        />
        <DemoFeedbackPlayer artistSlug={cleanSlug} />
      </div>

      <LiveGigMode
        artistSlug={cleanSlug}
        artistUserId={artistRecord.user_id || profile?.id}
        existingSongs={(variants || [])
          .map((v: { title?: string }) => v.title || "")
          .filter(Boolean)}
      />
      <div className="max-w-3xl mx-auto px-4 pb-12">
        <LiveGigMode
          artistSlug={cleanSlug}
          artistUserId={artistRecord.user_id || profile?.id}
          existingSongs={(variants || [])
            .map((v: { title?: string }) => v.title || "")
            .filter(Boolean)}
        />
        <ArtistVault
          artistSlug={cleanSlug}
          artistUserId={artistRecord.user_id || profile?.id}
        />
        <DemoFeedbackPlayer artistSlug={cleanSlug} />
      </div>

      <div className="max-w-3xl mx-auto px-4 pb-12">
        <DemoFeedbackPlayer artistSlug={cleanSlug} />
      </div>
    </div>
  );
}
