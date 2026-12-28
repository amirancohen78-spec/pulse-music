"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Crown, Trophy, Star } from "lucide-react";

interface FanScore {
  name: string;
  points: number;
}

export default function TopFansBadge({ artistSlug }: { artistSlug: string }) {
  const [topFans, setTopFans] = useState<FanScore[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTopFans() {
      const scores: Record<string, number> = {};

      // 1. איסוף נקודות מתגובות על סקיצות
      const { data: demos } = await supabase
        .from("demo_tracks")
        .select("id")
        .eq("artist_slug", artistSlug);

      const demoIds = (demos || []).map((d) => d.id);
      if (demoIds.length > 0) {
        const { data: demoComments } = await supabase
          .from("demo_comments")
          .select("author_name")
          .in("demo_id", demoIds);

        (demoComments || []).forEach((c) => {
          const name = c.author_name?.trim();
          if (name && name !== "מאזין אנונימי") {
            scores[name] = (scores[name] || 0) + 15;
          }
        });
      }

      // 2. איסוף נקודות מתגובות על שירים רשמיים
      const { data: artist } = await supabase
        .from("artists")
        .select("id")
        .ilike("artist_slug", artistSlug)
        .maybeSingle();

      if (artist?.id) {
        const { data: tracks } = await supabase
          .from("artist_tracks")
          .select("id")
          .eq("artist_id", artist.id);

        const trackIds = (tracks || []).map((t) => t.id);
        if (trackIds.length > 0) {
          const { data: trackComments } = await supabase
            .from("track_comments")
            .select("author_name")
            .in("track_id", trackIds);

          (trackComments || []).forEach((c) => {
            const name = c.author_name?.trim();
            if (name) {
              scores[name] = (scores[name] || 0) + 10;
            }
          });
        }
      }

      const sorted = Object.entries(scores)
        .map(([name, points]) => ({ name, points }))
        .sort((a, b) => b.points - a.points)
        .slice(0, 5);

      setTopFans(sorted);
      setLoading(false);
    }

    void loadTopFans();
  }, [artistSlug]);

  if (loading) return null;

  return (
    <section
      dir="rtl"
      className="my-6 rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-950/20 via-zinc-900 to-zinc-950 p-6 shadow-xl"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" />
          <h3 className="text-lg font-black text-white">
            מובילי הקהילה ותגי VIP 👑
          </h3>
        </div>
        <span className="text-[11px] text-amber-300/80 font-bold">
          מתעדכן לפי תגובות ופעילות
        </span>
      </div>

      {topFans.length === 0 ? (
        <p className="text-xs text-zinc-400">
          עדיין אין מעריצים מדורגים. הגיבו על שירים וסקיצות כדי לזכות בתג מעריץ
          VIP!
        </p>
      ) : (
        <div className="space-y-2">
          {topFans.map((fan, index) => (
            <div
              key={fan.name}
              className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                index === 0
                  ? "border-amber-400/50 bg-amber-500/10"
                  : "border-zinc-800 bg-zinc-950/70"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {index === 0 ? (
                  <Crown className="w-5 h-5 text-amber-400 shrink-0" />
                ) : (
                  <Star className="w-4 h-4 text-zinc-400 shrink-0" />
                )}
                <span className="text-sm font-extrabold text-white">
                  {fan.name}
                </span>
                {index === 0 && (
                  <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-zinc-950">
                    מעריץ על VIP #1
                  </span>
                )}
              </div>

              <span className="text-xs font-mono font-bold text-amber-300">
                {fan.points} נק׳
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
