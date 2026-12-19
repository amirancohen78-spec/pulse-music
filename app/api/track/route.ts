import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, artist_id, event_type, fan_contact } = body;

    if (!event_type || (!code && !artist_id)) {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400 },
      );
    }

    // זיהוי בוטים (ללא חסימת דפדפנים פנימיים של WhatsApp/Telegram)
    const userAgent = (request.headers.get("user-agent") || "").toLowerCase();
    const isBot =
      /bot|crawler|spider|facebookexternalhit|whatsapp link preview|telegrambot/i.test(
        userAgent,
      );
    const deviceBucket = isBot
      ? "bot"
      : /mobile|android|iphone|ipad/i.test(userAgent)
        ? "mobile"
        : "desktop";

    let targetArtistId = artist_id || null;
    let targetCampaignId = null;

    // איתור הקמפיין והאמן לפי קוד הקמפיין (אם סופק)
    if (code) {
      const { data: campaign } = await supabase
        .from("campaigns")
        .select("id, artist_id")
        .ilike("code", code)
        .single();

      if (campaign) {
        targetArtistId = campaign.artist_id;
        targetCampaignId = campaign.id;
      }
    }

    if (!targetArtistId) {
      return NextResponse.json(
        { error: "Artist or campaign not found" },
        { status: 404 },
      );
    }

    // אם מדובר בהרשמת מעריץ (Fan Capture) — שמירה גם בטבלת fan_leads
    if (event_type === "fan_subscribe" && fan_contact) {
      await supabase.from("fan_leads").insert({
        artist_id: targetArtistId,
        campaign_id: targetCampaignId,
        contact: String(fan_contact).trim(),
      });
    }

    // שמירת האירוע בטבלת click_logs
    const { error: insertError } = await supabase.from("click_logs").insert({
      artist_id: targetArtistId,
      campaign_id: targetCampaignId,
      event_type,
      device_bucket: deviceBucket,
    });

    if (insertError) {
      console.error("Supabase insert error:", insertError);
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Track API error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
