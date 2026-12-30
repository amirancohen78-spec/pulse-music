"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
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
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  function closeMenus() {
    setProfileMenuOpen(false);
    setMobileOpen(false);
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
    closeMenus();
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

      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 lg:gap-6">
          <Link
            href="/"
            onClick={closeMenus}
            className="whitespace-nowrap bg-gradient-to-l from-purple-400 to-emerald-400 bg-clip-text text-lg font-black tracking-tight text-transparent sm:text-xl"
          >
            PULSE MUSIC
          </Link>

          <div className="hidden items-center gap-2 sm:flex lg:gap-3">
            <Link
              href="/discover"
              onClick={closeMenus}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition lg:text-sm ${
                pathname === "/discover"
                  ? "bg-purple-600 text-white"
                  : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              גלה אמנים 🎧
            </Link>

            <Link
              href="/gigs"
              onClick={closeMenus}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition lg:text-sm ${
                pathname === "/gigs"
                  ? "bg-emerald-500 text-zinc-950"
                  : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              לוח נגנים 🎸
            </Link>

            {userEmail && (
              <>
                <Link
                  href="/studio"
                  onClick={closeMenus}
                  className={`hidden whitespace-nowrap rounded-lg px-3 py-1.5 text-xs transition lg:inline-block lg:text-sm ${
                    pathname === "/studio"
                      ? "bg-emerald-500 font-bold text-zinc-950 shadow-md shadow-emerald-500/20"
                      : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                  }`}
                >
                  סטודיו (4 שירים)
                </Link>

                <Link
                  href="/studio/makeover"
                  onClick={closeMenus}
                  className={`hidden items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs transition lg:inline-flex lg:text-sm ${
                    pathname === "/studio/makeover"
                      ? "bg-purple-600 font-bold text-white shadow-md shadow-purple-500/20"
                      : "border border-purple-500/25 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 hover:text-white"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Makeover AI</span>
                </Link>
              </>
            )}
          </div>
        </div>
        {/* אינדיקציית משתמש מחובר + תפריט פרופיל נפתח */}
        <div className="flex items-center gap-2.5">
          {userEmail ? (
            <>
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/90 py-1 pl-3 pr-1.5 transition hover:border-emerald-500/40"
                  aria-expanded={profileMenuOpen}
                  aria-label="תפריט משתמש"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-emerald-500 text-xs font-black text-zinc-950">
                    {initials}
                  </span>
                  <div className="flex flex-col text-right leading-tight">
                    <span className="max-w-[110px] truncate text-xs font-bold text-white sm:max-w-[150px]">
                      {displayName}
                    </span>
                    <span className="text-[10px] font-medium text-emerald-400">
                      מחובר ·{" "}
                      {planTier === "pro" ? "PRO ⭐" : planTier.toUpperCase()}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-zinc-400 transition-transform ${
                      profileMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {profileMenuOpen && (
                  <div className="absolute left-0 mt-2 w-56 origin-top-left rounded-2xl border border-zinc-800 bg-zinc-950/95 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl">
                    <div className="border-b border-zinc-800/80 px-3 py-2">
                      <p className="truncate text-xs font-bold text-white">
                        {displayName}
                      </p>
                      <p
                        className="truncate text-[11px] text-zinc-400"
                        dir="ltr"
                      >
                        {userEmail}
                      </p>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/dashboard"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-900 hover:text-white"
                      >
                        <LayoutDashboard className="h-4 w-4 text-emerald-400" />
                        <span>לוח בקרה (Dashboard)</span>
                      </Link>

                      <Link
                        href="/settings"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-900 hover:text-white"
                      >
                        <Settings className="h-4 w-4 text-zinc-400" />
                        <span>הגדרות פרופיל</span>
                      </Link>

                      {isAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-purple-300 transition hover:bg-purple-500/15 hover:text-purple-200"
                        >
                          <Shield className="h-4 w-4 text-purple-400" />
                          <span>ניהול אדמין</span>
                        </Link>
                      )}
                    </div>

                    <div className="border-t border-zinc-800/80 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleLogout()}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-400 transition hover:bg-rose-500/10"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>התנתק מהחשבון</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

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
                className="rounded-lg px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white sm:hidden"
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
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-medium text-zinc-200"
          >
            לוח בקרה (Dashboard)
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
            className="block rounded-lg border border-purple-500/30 bg-purple-950/60 px-3 py-2.5 text-sm font-bold text-purple-300"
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
