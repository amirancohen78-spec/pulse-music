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
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        setIsAdmin(
          profile?.role === "admin" || user.email === "amirancohen78@gmail.com",
        );
      } else {
        setUserEmail(null);
        setIsAdmin(false);
      }
    }

    void loadNavData();
  }, [pathname]);

  async function handleLogout() {
    await supabase.auth.signOut();
    setUserEmail(null);
    setIsAdmin(false);
    router.push("/login");
  }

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

      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="bg-gradient-to-l from-purple-400 to-emerald-400 bg-clip-text text-lg font-black tracking-tight text-transparent sm:text-xl"
          >
            PULSE MUSIC
          </Link>

          {/* תפריט למחשב */}
          {userEmail && (
            <div className="hidden items-center gap-2 text-sm md:flex">
              <Link
                href="/studio"
                className={`rounded-lg px-3 py-1.5 transition ${
                  pathname === "/studio"
                    ? "bg-emerald-500 font-bold text-zinc-950 shadow-md shadow-emerald-500/20"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                סטודיו (4 שירים וקהל יעד)
              </Link>

              <Link
                href="/settings"
                className={`rounded-lg px-3 py-1.5 transition ${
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
                  className={`rounded-lg px-3 py-1.5 transition ${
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

        {/* צד שמאל - משתמש / כפתור מובייל */}
        <div className="flex items-center gap-2">
          {userEmail ? (
            <>
              <span
                className="hidden text-xs text-zinc-400 lg:inline"
                dir="ltr"
              >
                {userEmail}
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="hidden rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 transition hover:text-white md:inline-block"
              >
                התנתק
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-200 md:hidden"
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
            <Link
              href="/login"
              className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400"
            >
              התחברות
            </Link>
          )}
        </div>
      </nav>

      {/* תפריט נפתח למובייל */}
      {mobileOpen && userEmail && (
        <div className="space-y-2 border-t border-zinc-800 bg-zinc-950 px-4 py-4 md:hidden">
          <p className="pb-1 text-xs text-zinc-400" dir="ltr">
            {userEmail}
          </p>
          <Link
            href="/studio"
            className="block rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-medium text-emerald-400"
          >
            סטודיו (4 שירים וקהל יעד)
          </Link>
          <Link
            href="/settings"
            className="block rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-medium text-zinc-200"
          >
            הגדרות פרופיל
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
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
