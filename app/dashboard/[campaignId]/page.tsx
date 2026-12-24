import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ArtistDashboard } from "@/components/ArtistDashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage(props: {
  params: Promise<{ campaignId: string }>;
}) {
  const { campaignId } = await props.params;

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("id, mode")
    .eq("id", campaignId)
    .single();

  if (!campaign) return notFound();

  const [{ data: sources }, { data: variants }, { data: liveEvents }] =
    await Promise.all([
      supabase
        .from("v_source_breakdown")
        .select("*")
        .eq("campaign_id", campaignId),
      supabase
        .from("v_variant_performance")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("variant_index", { ascending: true }),
      supabase
        .from("events")
        .select("id, event_type, source, platform, dwell_ms, created_at")
        .eq("campaign_id", campaignId)
        .order("created_at", { ascending: false })
        .limit(25),
    ]);

  return (
    <ArtistDashboard
      campaignId={campaign.id}
      initialMode={campaign.mode}
      initialSources={(sources ?? []) as never}
      initialVariants={(variants ?? []) as never}
      initialLiveEvents={(liveEvents ?? []) as never}
    />
  );
}
