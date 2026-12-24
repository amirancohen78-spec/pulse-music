"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type ArtistCard = {
  id: string;
  full_name: string | null;
  artist_slug: string | null;
  bio: string | null;
  plan_tier: string | null;
};

export default function DiscoverArtistsPage() {
  const [artists, setArtists] = useState<ArtistCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadArtists() {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, artist_slug, bio, plan_tier")
        .eq("status", "active")
        .not("artist_slug", "is", null)
        .order("created_at", { ascending: false });

      if (data) {
        setArtists(data as ArtistCard[]);
      }
      setLoading(false);
    }

    void loadArtists();
  }, []);

  const filtered = artists.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (a.full_name || "").toLowerCase().includes(q) ||
      (a.artist_slug || "").toLowerCase().includes(q) ||
      (a.bio || "").toLowerCase().includes(q)
    );
  });

  return (
    <main dir="rtl" className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <header className="space-y-3 border-b border-zinc-800 pb-6 text-center sm:text-right">
        <span className="inline-block rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-bold text-purple-300">
          PULSE COMMUNITY 🎧
        </span>
        <h1 className="text-2xl font-black text-white sm:text-4xl">
          גלה אמנים, האזן לסקיצות והצבע
        </h1>
        <p className="max-w-2xl text-sm text-zinc-400">
          היכנסו לעמודים של יוצרים עצמאיים בפלטפורמה, האזינו לשירים החדשים שלהם
          והשפיעו על הסינגל הבא שייצא
        </p>

        <div className="pt-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="חפש אמן לפי שם או סגנון..."
            className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900/90 px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </header>

      {loading ? (
        <p className="py-12 text-center text-sm text-zinc-400">
          טוען אמנים פעילים...
        </p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center">
          <p className="text-sm text-zinc-400">
            לא נמצאו אמנים התואמים לחיפוש שלך.
          </p>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((artist) => {
            const initials = (artist.full_name || artist.artist_slug || "A")
              .slice(0, 2)
              .toUpperCase();

            return (
              <article
                key={artist.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl transition hover:border-emerald-500/40"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-emerald-500 text-base font-black text-zinc-950">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-extrabold text-white">
                        {artist.full_name || artist.artist_slug}
                      </h2>
                      <p className="text-xs text-zinc-400" dir="ltr">
                        /{artist.artist_slug}
                      </p>
                    </div>
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-zinc-300">
                    {artist.bio ||
                      "אמן יוצר ב-Pulse Music · היכנסו להאזין ולהצביע לסקיצות החדשות."}
                  </p>
                </div>

                <Link
                  href={`/${artist.artist_slug}`}
                  className="block w-full rounded-xl bg-emerald-500 py-2.5 text-center text-xs font-extrabold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400"
                >
                  כניסה לעמוד והצבעה 🔥
                </Link>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
