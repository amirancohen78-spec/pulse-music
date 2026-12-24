import { supabase } from "./supabase";

export type SourceChannel =
  | "ig_story"
  | "ig_bio"
  | "tiktok"
  | "whatsapp"
  | "youtube"
  | "direct"
  | "other";

export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "server";
  const key = "am_session_id";
  let id = window.localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem(key, id);
  }
  return id;
}

export function normalizeSource(raw: string | null): SourceChannel {
  const allowed: SourceChannel[] = [
    "ig_story",
    "ig_bio",
    "tiktok",
    "whatsapp",
    "youtube",
    "direct",
    "other",
  ];
  if (raw && allowed.includes(raw as SourceChannel)) {
    return raw as SourceChannel;
  }
  return "direct";
}

export async function trackPageView(params: {
  campaignId: string;
  source: SourceChannel;
  refBy?: string | null;
}) {
  const sessionId = getOrCreateSessionId();
  const guardKey = `am_pv_${params.campaignId}_${sessionId}`;
  if (
    typeof window !== "undefined" &&
    window.sessionStorage.getItem(guardKey)
  ) {
    return;
  }

  await supabase.from("events").insert({
    campaign_id: params.campaignId,
    variant_id: null,
    event_type: "page_view",
    source: params.source,
    ref_by: params.refBy || null,
    session_id: sessionId,
  });

  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(guardKey, "1");
  }
}
