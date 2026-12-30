"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [planTier, setPlanTier] = useState<string>("free");
  const [isAdmin, setIsAdmin] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    async function loadNavData() {
      const [{ data: authData }, { data: sysData }] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from("system_settings")
          .select("global_announcement")
          .eq("id", 1)
          .maybeSingle(),
      ]);

      if (sysData?.global_announcement) {
        setAnnouncement(sysData.global_announcement);
      }

      const user = authData?.user;
      if (user) {
        setUserEmail(user.email ?? null);
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, full_name, plan_tier")
          .eq("id", user.id)
          .maybeSingle();

        setDisplayName(
          profile?.full_name?.trim() ||
            user.email?.split("@")[0] ||
            "אמן מחובר",
        );
        setPlanTier(profile?.plan_tier || "free");
        setIsAdmin(
          profile?.role === "admin" || user.email === "amirancohen78@gmail.com",
        );
      } else {
        setUserEmail(null);
        setDisplayName(null);
        setIsAdmin(false);
      }
    }

    void loadNavData();
  }, [pathname]);

  async function handleLogout() {
    await supabase.auth.signOut();
    setUserEmail(null);
    setDisplayName(null);
    setIsAdmin(false);
    setMobileOpen(false);
    router.push("/login");
  }

  const initials = (displayName || userEmail || "U").slice(0, 2).toUpperCase();
  return (
    <header
      dir="rtl"
      className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md"
    >
      {announcement && (
        <div className="bg-gradient-to-l from-purple-600 to-emerald-600 px-3 py-1.5 text-center text-xs font-bold text-white">
          {announcement}
        </div>
      )}

      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 lg:gap-5 min-w-0">
          <Link
            href="/"
            className="whitespace-nowrap bg-gradient-to-l from-purple-400 to-emerald-400 bg-clip-text text-lg font-black tracking-tight text-transparent sm:text-xl"
          >
            PULSE MUSIC
          </Link>
          <Link
            href="/discover"
            className={`hidden sm:inline-block whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition lg:text-sm ${
              pathname === "/discover"
                ? "bg-purple-600 text-white"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            גלה אמנים 🎧
          </Link>
          <Link
            href="/gigs"
            className={`hidden sm:inline-block whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition lg:text-sm ${
              pathname === "/gigs"
                ? "bg-emerald-500 text-zinc-950"
                : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            לוח נגנים 🎸
          </Link>
          {userEmail && (
            <div className="hidden items-center gap-1.5 text-xs lg:text-sm lg:flex">
              <Link
                href="/studio"
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${
                  pathname === "/studio"
                    ? "bg-emerald-500 font-bold text-zinc-950 shadow-md shadow-emerald-500/20"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                סטודיו (4 שירים)
              </Link>

              <Link
                href="/studio/makeover"
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${
                  pathname === "/studio/makeover"
                    ? "bg-purple-600 font-bold text-white shadow-md shadow-purple-500/20"
                    : "text-purple-300 hover:bg-purple-500/15 hover:text-white"
                }`}
              >
                Makeover AI
              </Link>

              <Link
                href="/settings"
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${
                  pathname === "/settings"
                    ? "bg-zinc-800 font-semibold text-white"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                הגדרות פרופיל
              </Link>

              {isAdmin && (
                <Link
                  href="/admin"
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${
                    pathname === "/admin"
                      ? "bg-purple-600 font-bold text-white shadow-md shadow-purple-500/20"
                      : "border border-purple-500/30 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20"
                  }`}
                >
                  ניהול אדמין
                </Link>
              )}
            </div>
          )}
        </div>

        {/* אינדיקציית משתמש מחובר */}
        <div className="flex items-center gap-2.5">
          {userEmail ? (
            <>
              <Link
                href="/settings"
                className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/90 py-1 pl-3 pr-1.5 transition hover:border-emerald-500/40"
                title={`מחובר בתור ${userEmail}`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-emerald-500 text-xs font-black text-zinc-950">
                  {initials}
                </span>
                <div className="flex flex-col text-right leading-tight">
                  <span className="max-w-[110px] truncate text-xs font-bold text-white sm:max-w-[160px]">
                    {displayName}
                  </span>
                  <span className="text-[10px] font-medium text-emerald-400">
                    מחובר ·{" "}
                    {planTier === "pro" ? "PRO ⭐" : planTier.toUpperCase()}
                  </span>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => void handleLogout()}
                className="hidden whitespace-nowrap rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 transition hover:text-white lg:inline-block"
              >
                התנתק
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-200 lg:hidden"
                aria-label="תפריט"
              >
                {mobileOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/privacy"
                className="sm:hidden rounded-lg px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white"
              >
                מדיניות
              </Link>
              <Link
                href="/login"
                className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                התחברות / הרשמה
              </Link>
            </div>
          )}
        </div>
      </nav>

      {/* תפריט נפתח למובייל / טאבלט */}
      {mobileOpen && userEmail && (
        <div className="space-y-2 border-t border-zinc-800 bg-zinc-950 px-4 py-4 lg:hidden">
          <div className="mb-2 flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
            <div>
              <p className="text-sm font-bold text-white">{displayName}</p>
              <p className="text-xs text-zinc-400" dir="ltr">
                {userEmail}
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
              {planTier.toUpperCase()}
            </span>
          </div>
          <Link
            href="/discover"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-medium text-white"
          >
            גלה אמנים 🎧
          </Link>
          <Link
            href="/gigs"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-medium text-purple-300"
          >
            לוח נגנים והופעות 🎸
          </Link>

          <Link
            href="/studio"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-medium text-emerald-400"
          >
            סטודיו (4 שירים וקהל יעד)
          </Link>
          <Link
            href="/studio/makeover"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg bg-purple-950/60 border border-purple-500/30 px-3 py-2.5 text-sm font-bold text-purple-300"
          >
            Mix &amp; Melody Makeover AI ✨
          </Link>
          <Link
            href="/settings"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-medium text-zinc-200"
          >
            הגדרות פרופיל
          </Link>
          <Link
            href="/privacy"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-medium text-zinc-300"
          >
            מדיניות פרטיות
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg bg-purple-950/60 px-3 py-2.5 text-sm font-medium text-purple-300"
            >
              ניהול אדמין
            </Link>
          )}
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-2 w-full rounded-lg border border-zinc-800 py-2 text-center text-xs text-zinc-400"
          >
            התנתק מהחשבון
          </button>
        </div>
      )}
    </header>
  );
}
