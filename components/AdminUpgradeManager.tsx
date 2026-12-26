"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Crown, Check, X, ShieldCheck, RefreshCw } from "lucide-react";

const ADMIN_EMAIL = "amirancohen78@gmail.com";

interface UpgradeRequestProfile {
  id: string;
  full_name: string | null;
  artist_slug: string | null;
  plan_tier: string | null;
  requested_plan: string | null;
}
interface AdminUpgradeManagerProps {
  onApproved?: () => void;
}

export const AdminUpgradeManager: React.FC<AdminUpgradeManagerProps> = ({
  onApproved,
}) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [requests, setRequests] = useState<UpgradeRequestProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function initAdmin() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        setIsAdmin(true);
        const { data } = await supabase
          .from("profiles")
          .select("id, full_name, artist_slug, plan_tier, requested_plan")
          .not("requested_plan", "is", null);

        if (active) {
          setRequests((data as UpgradeRequestProfile[]) || []);
        }
      }
      if (active) setLoading(false);
    }

    initAdmin();
    return () => {
      active = false;
    };
  }, []);

  const reloadRequests = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, artist_slug, plan_tier, requested_plan")
      .not("requested_plan", "is", null);
    setRequests((data as UpgradeRequestProfile[]) || []);
    setLoading(false);
  };

  const handleApprove = async (profile: UpgradeRequestProfile) => {
    if (!profile.requested_plan) return;
    setProcessingId(profile.id);

    const { error } = await supabase
      .from("profiles")
      .update({
        plan_tier: profile.requested_plan,
        requested_plan: null,
      })
      .eq("id", profile.id);

    // עדכון מקביל גם בטבלת artists אם קיימת שורה למשתמש הזה
    await supabase
      .from("artists")
      .update({ plan_tier: profile.requested_plan })
      .eq("user_id", profile.id);

    setProcessingId(null);
    if (!error) {
      reloadRequests();
    } else {
      alert("שגיאה באישור השדרוג: " + error.message);
    }
    if (!error) {
      reloadRequests();
      onApproved?.();
    }
  };

  const handleReject = async (profileId: string) => {
    setProcessingId(profileId);
    await supabase
      .from("profiles")
      .update({ requested_plan: null })
      .eq("id", profileId);
    setProcessingId(null);
    reloadRequests();
  };

  if (!isAdmin) return null;

  return (
    <div
      dir="rtl"
      className="p-5 rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-amber-950/25 border border-amber-500/40 shadow-2xl space-y-4 text-right"
    >
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>פאנל מנהל מערכת (Admin)</span>
          </span>
          <h3 className="text-lg font-extrabold text-white">
            בקשות שדרוג מנויים ממתינות ({requests.length})
          </h3>
        </div>

        <button
          type="button"
          onClick={reloadRequests}
          className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
          title="רענן בקשות"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-zinc-400 py-4 text-center">
          בודק בקשות שדרוג...
        </p>
      ) : requests.length === 0 ? (
        <p className="text-xs text-zinc-400 py-4 text-center bg-zinc-950/60 rounded-2xl border border-zinc-800">
          אין כרגע בקשות שדרוג ממתינות לאישור.
        </p>
      ) : (
        <div className="space-y-2.5">
          {requests.map((req) => (
            <div
              key={req.id}
              className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span className="font-bold text-sm text-white">
                    {req.full_name || req.artist_slug || "משתמש רשום"}
                  </span>
                  {req.artist_slug && (
                    <span className="text-xs text-zinc-500" dir="ltr">
                      /{req.artist_slug}
                    </span>
                  )}
                </div>
                <div className="text-xs text-zinc-400">
                  מסלול נוכחי:{" "}
                  <strong className="text-zinc-200 uppercase">
                    {req.plan_tier || "free"}
                  </strong>{" "}
                  ← מבקש לעבור ל:{" "}
                  <strong className="text-amber-300 uppercase">
                    {req.requested_plan}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={processingId === req.id}
                  onClick={() => handleApprove(req)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>אשר שדרוג</span>
                </button>
                <button
                  type="button"
                  disabled={processingId === req.id}
                  onClick={() => handleReject(req.id)}
                  className="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 font-bold text-xs flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>דחה</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
