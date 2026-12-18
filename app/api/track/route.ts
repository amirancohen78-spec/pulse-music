import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, event_type } = body;

    if (!code || !event_type) {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400 },
      );
    }

    // זיהוי בסיסי של בוטים וסוג מכשיר
    const userAgent = (request.headers.get("user-agent") || "").toLowerCase();
    const isBot =
      /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram/i.test(
        userAgent,
      );
    const deviceBucket = isBot
      ? "bot"
      : /mobile|android|iphone|ipad/i.test(userAgent)
        ? "mobile"
        : "desktop";

    // איתור הקמפיין והאמן לפי קוד הקמפיין (ללא תלות באותיות גדולות/קטנות)
    const { data: campaign, error: campError } = await supabase
      .from("campaigns")
      .select("id, artist_id")
      .ilike("code", code)
      .single();

    if (campError || !campaign) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 },
      );
    }

    // שמירת האירוע בטבלת click_logs
    const { error: insertError } = await supabase.from("click_logs").insert({
      artist_id: campaign.artist_id,
      campaign_id: campaign.id,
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
