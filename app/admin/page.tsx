"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import AdminPrivacyEditor from "@/components/AdminPrivacyEditor";

type PlanTier = "free" | "plus" | "pro";

type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  artist_slug: string | null;
  role: "artist" | "admin";
  status: "active" | "suspended";
  plan?: PlanTier | null;
  plan_tier?: PlanTier | null;
  created_at: string;
};

type CampaignRow = {
  id: string;
  title: string;
  slug: string;
  mode: "test" | "focus";
  created_at: string;
};

type SystemSettings = {
  allow_registrations: boolean;
  ai_advisor_enabled: boolean;
  max_tracks_per_campaign: number;
  maintenance_mode: boolean;
  global_announcement: string;
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [adminTab, setAdminTab] = useState<
    "overview" | "users" | "campaigns" | "privacy"
  >("overview");

  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [stats, setStats] = useState({ totalEvents: 0, totalVotes: 0 });
  const [settings, setSettings] = useState<SystemSettings>({
    allow_registrations: true,
    ai_advisor_enabled: true,
    max_tracks_per_campaign: 4,
    maintenance_mode: false,
    global_announcement: "",
  });
  const loadAllData = useCallback(async () => {
    try {
      const [
        { data: profilesData },
        { data: campaignsData },
        { data: settingsData },
        { count: eventsCount },
        { count: votesCount },
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("campaigns")
          .select("id, title, slug, mode, created_at")
          .order("created_at", { ascending: false }),
        supabase.from("system_settings").select("*").eq("id", 1).maybeSingle(),
        supabase.from("events").select("*", { count: "exact", head: true }),
        supabase.from("fan_votes").select("*", { count: "exact", head: true }),
      ]);

      if (profilesData) setProfiles(profilesData as ProfileRow[]);
      if (campaignsData) setCampaigns(campaignsData as CampaignRow[]);
      if (settingsData) {
        setSettings({
          allow_registrations: settingsData.allow_registrations ?? true,
          ai_advisor_enabled: settingsData.ai_advisor_enabled ?? true,
          max_tracks_per_campaign: settingsData.max_tracks_per_campaign ?? 4,
          maintenance_mode: settingsData.maintenance_mode ?? false,
          global_announcement: settingsData.global_announcement ?? "",
        });
      }
      setStats({
        totalEvents: eventsCount ?? 0,
        totalVotes: votesCount ?? 0,
      });
    } catch (err) {
      console.error("Admin load error:", err);
    }
  }, []);

  useEffect(() => {
    async function checkAdmin() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.push("/login");
          return;
        }

        const { data: myProfile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        const isOwnerEmail = user.email === "amirancohen78@gmail.com";

        if (myProfile?.role !== "admin" && !isOwnerEmail) {
          router.push("/");
          return;
        }

        setAuthorized(true);
        await loadAllData();
      } catch (err) {
        console.error("Check admin failed:", err);
      } finally {
        setLoading(false);
      }
    }

    void checkAdmin();
  }, [router, loadAllData]);
  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setNotice(null);

    const { error } = await supabase.from("system_settings").upsert({
      id: 1,
      ...settings,
      updated_at: new Date().toISOString(),
    });

    setSavingSettings(false);
    setNotice(
      error
        ? `שגיאה בשמירת הגדרות: ${error.message}`
        : "הגדרות המערכת עודכנו בהצלחה ✓",
    );
  }

  async function toggleUserStatus(
    userId: string,
    current: "active" | "suspended",
  ) {
    const next = current === "active" ? "suspended" : "active";
    await supabase.from("profiles").update({ status: next }).eq("id", userId);
    await loadAllData();
  }

  async function toggleUserRole(userId: string, current: "artist" | "admin") {
    const next = current === "artist" ? "admin" : "artist";
    await supabase.from("profiles").update({ role: next }).eq("id", userId);
    await loadAllData();
  }

  async function setUserPlanTier(userId: string, nextTier: PlanTier) {
    setNotice(null);
    const { error } = await supabase
      .from("profiles")
      .update({ plan_tier: nextTier, plan: nextTier })
      .eq("id", userId);

    if (error) {
      alert("שגיאה בעדכון מסלול המנוי: " + error.message);
      return;
    }

    setProfiles((prev) =>
      prev.map((row) =>
        row.id === userId
          ? { ...row, plan_tier: nextTier, plan: nextTier }
          : row,
      ),
    );
    setNotice(`מסלול המשתמש עודכן בהצלחה ל-${nextTier.toUpperCase()} ✓`);
    await loadAllData();
  }

  async function deleteCampaign(campaignId: string) {
    if (!window.confirm("למחוק את הקמפיין לצמיתות?")) return;
    await supabase.from("campaigns").delete().eq("id", campaignId);
    await loadAllData();
  }

  if (loading) {
    return (
      <main
        dir="rtl"
        className="mx-auto max-w-5xl p-6 text-center text-zinc-400"
      >
        מאמת הרשאות מנהל וטוען נתונים...
      </main>
    );
  }

  if (!authorized) {
    return (
      <main
        dir="rtl"
        className="mx-auto max-w-5xl p-6 text-center text-red-400"
      >
        אין לך הרשאות גישה לעמוד זה.
      </main>
    );
  }
  return (
    <main
      dir="rtl"
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 pb-28"
    >
      <header className="flex flex-col gap-4 border-b border-zinc-800 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            לוח בקרה לאדמין – שליטה במערכת
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            ניהול הגדרות האתר ברקע, אמנים רשומים וקמפיינים פעילים
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAllData()}
          className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 sm:w-auto cursor-pointer"
        >
          רענן נתונים 🔄
        </button>
      </header>

      {/* סרגל 4 לשוניות קומפקטי לנייד ומסודר למחשב */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-2 sticky top-2 z-20 shadow-xl">
        {[
          { id: "overview", label: "📊 סקירה והגדרות" },
          { id: "users", label: `👥 משתמשים (${profiles.length})` },
          { id: "campaigns", label: `🎵 קמפיינים (${campaigns.length})` },
          { id: "privacy", label: "🛡️ פרטיות ותקנון" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setAdminTab(
                tab.id as "overview" | "users" | "campaigns" | "privacy",
              );
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              adminTab === tab.id
                ? "bg-emerald-500 text-zinc-950 shadow-md"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {adminTab === "overview" && (
        <>
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 shadow-lg">
              <p className="text-xs text-zinc-400">אמנים ומשתמשים</p>
              <p className="mt-1 text-2xl font-black text-white">
                {profiles.length}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 shadow-lg">
              <p className="text-xs text-zinc-400">קמפיינים במערכת</p>
              <p className="mt-1 text-2xl font-black text-emerald-400">
                {campaigns.length}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 shadow-lg">
              <p className="text-xs text-zinc-400">סה״כ אירועי האזנה וקליקים</p>
              <p className="mt-1 text-2xl font-black text-purple-400">
                {stats.totalEvents}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 shadow-lg">
              <p className="text-xs text-zinc-400">סה״כ הצבעות מאזינים</p>
              <p className="mt-1 text-2xl font-black text-white">
                {stats.totalVotes}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl sm:p-6">
            <h2 className="mb-4 text-lg font-bold text-white">
              הגדרות מערכת גלובליות (רקע)
            </h2>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-sm text-zinc-200">
                  <input
                    type="checkbox"
                    checked={settings.allow_registrations}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        allow_registrations: e.target.checked,
                      })
                    }
                    className="accent-emerald-500"
                  />
                  אפשר הרשמת אמנים חדשים
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-sm text-zinc-200">
                  <input
                    type="checkbox"
                    checked={settings.ai_advisor_enabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        ai_advisor_enabled: e.target.checked,
                      })
                    }
                    className="accent-emerald-500"
                  />
                  מנוע ייעוץ קהל יעד (AI) פעיל
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-sm text-zinc-200">
                  <input
                    type="checkbox"
                    checked={settings.maintenance_mode}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        maintenance_mode: e.target.checked,
                      })
                    }
                    className="accent-purple-500"
                  />
                  מצב תחזוקה (חסימת גישה)
                </label>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-sm text-zinc-200">
                  <span>מקסימום שירים:</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={settings.max_tracks_per_campaign}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        max_tracks_per_campaign: Number(e.target.value) || 4,
                      })
                    }
                    className="w-16 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-center text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">
                  הודעת מערכת גלובלית (באנר לאמנים)
                </label>
                <input
                  value={settings.global_announcement}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      global_announcement: e.target.value,
                    })
                  }
                  placeholder="השאר ריק כדי להסתיר, או כתוב הודעה שתוצג למשתמשים..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {notice && (
                <p className="text-sm font-medium text-emerald-400">{notice}</p>
              )}

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50 sm:w-auto cursor-pointer"
              >
                {savingSettings ? "שומר..." : "שמור הגדרות מערכת"}
              </button>
            </form>
          </section>
        </>
      )}
      {adminTab === "users" && (
        <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl sm:p-6">
          <h2 className="text-lg font-bold text-white">ניהול משתמשים ואמנים</h2>
          <div className="divide-y divide-zinc-800">
            {profiles.map((p) => {
              const currentTier: PlanTier =
                (p.plan_tier as PlanTier) || (p.plan as PlanTier) || "free";

              return (
                <div
                  key={p.id}
                  className="flex flex-col gap-3 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-white">
                      {p.full_name || "ללא שם"}{" "}
                      <span
                        className="text-xs font-normal text-zinc-400"
                        dir="ltr"
                      >
                        ({p.email || "ללא אימייל"}) · Slug:{" "}
                        {p.artist_slug || "-"}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      תפקיד:{" "}
                      <strong
                        className={
                          p.role === "admin"
                            ? "text-purple-400"
                            : "text-zinc-200"
                        }
                      >
                        {p.role}
                      </strong>{" "}
                      · מסלול נוכחי:{" "}
                      <strong
                        className={
                          currentTier === "pro"
                            ? "text-amber-400"
                            : currentTier === "plus"
                              ? "text-emerald-400"
                              : "text-zinc-400"
                        }
                      >
                        {currentTier === "pro"
                          ? "PRO (79 ₪)"
                          : currentTier === "plus"
                            ? "ביניים Plus (39 ₪)"
                            : "רגיל Free (0 ₪)"}
                      </strong>{" "}
                      · סטטוס:{" "}
                      <strong
                        className={
                          p.status === "active"
                            ? "text-emerald-400"
                            : "text-red-400"
                        }
                      >
                        {p.status}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-xl border border-zinc-700 bg-zinc-950 p-1">
                      {(
                        [
                          { id: "free", label: "רגיל Free" },
                          { id: "plus", label: "ביניים Plus" },
                          { id: "pro", label: "PRO" },
                        ] as const
                      ).map((tierOption) => (
                        <button
                          key={tierOption.id}
                          type="button"
                          onClick={() =>
                            void setUserPlanTier(p.id, tierOption.id)
                          }
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                            currentTier === tierOption.id
                              ? tierOption.id === "pro"
                                ? "bg-amber-500 text-zinc-950"
                                : tierOption.id === "plus"
                                  ? "bg-emerald-500 text-zinc-950"
                                  : "bg-zinc-700 text-white"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {tierOption.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => void toggleUserRole(p.id, p.role)}
                      className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700 cursor-pointer"
                    >
                      שנה ל-{p.role === "admin" ? "אמן" : "אדמין"}
                    </button>

                    <button
                      type="button"
                      onClick={() => void toggleUserStatus(p.id, p.status)}
                      className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700 cursor-pointer"
                    >
                      {p.status === "active" ? "השעה חשבון" : "הפעל חשבון"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {adminTab === "campaigns" && (
        <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl sm:p-6">
          <h2 className="text-lg font-bold text-white">כל הקמפיינים באתר</h2>
          <div className="divide-y divide-zinc-800">
            {campaigns.map((c) => (
              <div
                key={c.id}
                className="flex flex-col gap-3 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-bold text-white">{c.title}</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Slug: {c.slug} · מצב:{" "}
                    <strong className="text-emerald-400">{c.mode}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`/dashboard/${c.id}`}
                    className="rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-700"
                  >
                    דשבורד
                  </a>
                  <button
                    type="button"
                    onClick={() => void deleteCampaign(c.id)}
                    className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 cursor-pointer"
                  >
                    מחק
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {adminTab === "privacy" && (
        <section className="mt-4">
          <AdminPrivacyEditor />
        </section>
      )}
    </main>
  );
}
