"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Trophy, Flame, Users, Gift } from "lucide-react";

interface AmbassadorRank {
  ambassador_name: string;
  referral_count: number;
}

interface FanLeaderboardProps {
  artistId: string;
  artistName: string;
  accentHex?: string;
  rewardText?: string;
}

export const FanLeaderboard: React.FC<FanLeaderboardProps> = ({
  artistId,
  artistName,
  accentHex = "#10b981",
  rewardText = "המובילים בדירוג זוכים בכניסה לבאלאנס או סינגל חתום! 🎁",
}) => {
  const [leaders, setLeaders] = useState<AmbassadorRank[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLeaderboard() {
      setLoading(true);
      const { data, error } = await supabase
        .from("artist_ambassador_leaderboard")
        .select("ambassador_name, referral_count")
        .eq("artist_id", artistId)
        .limit(5);

      if (!error && data) {
        setLeaders(data as AmbassadorRank[]);
      }
      setLoading(false);
    }

    if (artistId) {
      fetchLeaderboard();
    }
  }, [artistId]);

  const getRankBadge = (index: number) => {
    if (index === 0) return "🥇";
    if (index === 1) return "🥈";
    if (index === 2) return "🥉";
    return `#${index + 1}`;
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-2xl mx-auto bg-zinc-900/90 backdrop-blur-md text-white rounded-3xl border border-zinc-800 shadow-2xl p-6 space-y-5 text-right"
    >
      {/* כותרת */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <span
            style={{
              backgroundColor: `${accentHex}20`,
              color: accentHex,
              borderColor: `${accentHex}45`,
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border mb-2"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>נבחרת השגרירים</span>
          </span>
          <h3 className="text-xl font-extrabold tracking-tight">
            השגרירים המובילים של {artistName}
          </h3>
        </div>
      </div>

      {/* קופסת תגמולים למעריצים */}
      <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 flex items-center gap-3 text-xs text-zinc-300">
        <Gift className="w-5 h-5 shrink-0" style={{ color: accentHex }} />
        <span>{rewardText}</span>
      </div>

      {/* רשימת הדירוג */}
      {loading ? (
        <div className="text-center py-6 text-xs text-zinc-500">
          טוען דירוג שגרירים...
        </div>
      ) : leaders.length === 0 ? (
        <div className="text-center py-8 px-4 space-y-2 bg-zinc-950/60 rounded-2xl border border-zinc-800/80">
          <Users className="w-7 h-7 mx-auto text-zinc-600" />
          <p className="text-sm font-bold text-zinc-300">
            המקום ה-1 עדיין פנוי!
          </p>
          <p className="text-xs text-zinc-500">
            צרו לינק שגרירים אישי למטה, שתפו עם חברים והובילו את הטבלה.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {leaders.map((leader, index) => {
            const isFirst = index === 0;
            return (
              <div
                key={leader.ambassador_name}
                style={
                  isFirst
                    ? {
                        borderColor: `${accentHex}60`,
                        backgroundColor: `${accentHex}12`,
                      }
                    : undefined
                }
                className={`flex items-center justify-between p-3.5 rounded-2xl border transition ${
                  isFirst ? "shadow-lg" : "bg-zinc-950/70 border-zinc-800/90"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg font-black w-8 text-center">
                    {getRankBadge(index)}
                  </span>
                  <div>
                    <span
                      className="font-bold text-sm text-white block"
                      dir="ltr"
                    >
                      @{leader.ambassador_name}
                    </span>
                    {isFirst && (
                      <span
                        className="text-[10px] font-bold flex items-center gap-1"
                        style={{ color: accentHex }}
                      >
                        <Flame className="w-3 h-3" /> מוביל/ת הטבלה
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-left">
                  <span
                    className="text-base font-black tabular-nums block"
                    style={{ color: isFirst ? accentHex : "#ffffff" }}
                  >
                    {leader.referral_count}
                  </span>
                  <span className="text-[10px] text-zinc-500">הפניות</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
