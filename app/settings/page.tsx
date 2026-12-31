"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type SocialLinks = {
  spotify: string;
  instagram: string;
  tiktok: string;
  youtube: string;
};

export default function UserSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [artistSlug, setArtistSlug] = useState("");
  const [bio, setBio] = useState("");
  const [socials, setSocials] = useState<SocialLinks>({
    spotify: "",
    instagram: "",
    tiktok: "",
    youtube: "",
  });

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      setUserId(user.id);
      setEmail(user.email ?? "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (profile) {
        setFullName(profile.full_name ?? "");
        setArtistSlug(profile.artist_slug ?? "");
        setBio(profile.bio ?? "");
        if (profile.social_links) {
          setSocials({
            spotify: profile.social_links.spotify ?? "",
            instagram: profile.social_links.instagram ?? "",
            tiktok: profile.social_links.tiktok ?? "",
            youtube: profile.social_links.youtube ?? "",
          });
        }
      }
      setLoading(false);
    }

    void loadProfile();
  }, [router]);

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      setPasswordMsg({
        type: "err",
        text: "הסיסמה החדשה חייבת להכיל לפחות 6 תווים.",
      });
      return;
    }

    setUpdatingPassword(true);
    setPasswordMsg(null);

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    setUpdatingPassword(false);

    if (error) {
      setPasswordMsg({
        type: "err",
        text: `שגיאה בעדכון הסיסמה: ${error.message}`,
      });
    } else {
      setNewPassword("");
      setPasswordMsg({
        type: "ok",
        text: "הסיסמה החדשה נשמרה בהצלחה! מעכשיו תוכל להתחבר איתה ✓",
      });
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;

    setSaving(true);
    setMessage(null);

    const cleanSlug = artistSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-");

    const { error } = await supabase.from("profiles").upsert({
      id: userId,
      email,
      full_name: fullName.trim(),
      artist_slug: cleanSlug || null,
      bio: bio.trim(),
      social_links: socials,
      updated_at: new Date().toISOString(),
    });

    setSaving(false);

    if (error) {
      setMessage({
        type: "err",
        text: error.message.includes("unique")
          ? "שם המשתמש (Slug) הזה כבר תפוס, בחר שם אחר."
          : `שגיאה בשמירה: ${error.message}`,
      });
    } else {
      setArtistSlug(cleanSlug);
      setMessage({ type: "ok", text: "ההגדרות נשמרו בהצלחה ✓" });
    }
  }

  if (loading) {
    return (
      <main
        dir="rtl"
        className="mx-auto max-w-2xl p-8 text-center text-zinc-400"
      >
        טוען הגדרות פרופיל...
      </main>
    );
  }
  return (
    <main
      dir="rtl"
      className="mx-auto max-w-2xl space-y-6 px-4 py-8 pb-28 sm:px-6"
    >
      <header className="border-b border-zinc-800 pb-4">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
          הגדרות פרופיל ואבטחת חשבון
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          עדכון סיסמה, פרטי אמן וקישורים לעמודי המוזיקה שלך
        </p>
      </header>

      {/* כרטיס בחירת סיסמה חדשה (לאיפוס דרך המייל או שינוי יזום) */}
      <form
        onSubmit={handlePasswordUpdate}
        className="space-y-4 rounded-2xl border border-purple-500/35 bg-gradient-to-b from-purple-950/30 to-zinc-900/80 p-5 shadow-xl sm:p-6"
      >
        <div className="flex items-center gap-2 text-sm font-black text-purple-300">
          <KeyRound className="h-4 w-4" />
          <span>הגדרת סיסמה חדשה לחשבון</span>
        </div>
        <p className="text-xs text-zinc-400">
          אם הגעת לכאן מקישור איפוס סיסמה במייל או שברצונך לשנות סיסמה, הקלד כאן
          סיסמה חדשה ושמור:
        </p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              dir="ltr"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="הזן סיסמה חדשה (לפחות 6 תווים)"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-10 pr-3.5 py-2.5 text-sm text-white text-left placeholder-zinc-600 focus:border-purple-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute left-3 top-2.5 text-zinc-400 hover:text-white cursor-pointer"
              aria-label={showPassword ? "הסתר סיסמה" : "הצג סיסמה"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          <button
            type="submit"
            disabled={updatingPassword}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-purple-600/20 transition disabled:opacity-50 cursor-pointer"
          >
            {updatingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{updatingPassword ? "מעדכן..." : "עדכן סיסמה"}</span>
          </button>
        </div>

        {passwordMsg && (
          <p
            className={`rounded-xl p-3 text-xs font-bold ${
              passwordMsg.type === "ok"
                ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {passwordMsg.text}
          </p>
        )}
      </form>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl sm:p-6"
      >
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-400">
            אימייל (חשבון מחובר)
          </label>
          <input
            disabled
            value={email}
            dir="ltr"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950/60 px-3.5 py-2.5 text-sm text-zinc-500"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">
              שם במה / שם האמן
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="לדוגמה: עמירן כהן"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">
              כתובת עמוד אישי (Slug באנגלית)
            </label>
            <input
              value={artistSlug}
              onChange={(e) => setArtistSlug(e.target.value)}
              placeholder="amiran"
              dir="ltr"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300">
            ביוגרפיה קצרה וסגנון מוזיקלי
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="ספר בקצרה על המוזיקה שלך, הז'אנר וההשפעות..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <fieldset className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
          <legend className="px-2 text-xs font-bold text-purple-400">
            קישורים לעמודי האמן (לצורך סטטיסטיקה ודף נחיתה)
          </legend>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs text-zinc-400">Spotify</label>
              <input
                dir="ltr"
                type="url"
                value={socials.spotify}
                onChange={(e) =>
                  setSocials({ ...socials, spotify: e.target.value })
                }
                placeholder="https://spotify.com..."
                className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400">Instagram</label>
              <input
                dir="ltr"
                type="url"
                value={socials.instagram}
                onChange={(e) =>
                  setSocials({ ...socials, instagram: e.target.value })
                }
                placeholder="https://instagram.com..."
                className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400">TikTok</label>
              <input
                dir="ltr"
                type="url"
                value={socials.tiktok}
                onChange={(e) =>
                  setSocials({ ...socials, tiktok: e.target.value })
                }
                placeholder="https://tiktok.com@..."
                className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400">YouTube</label>
              <input
                dir="ltr"
                type="url"
                value={socials.youtube}
                onChange={(e) =>
                  setSocials({ ...socials, youtube: e.target.value })
                }
                placeholder="https://youtube.com@..."
                className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </fieldset>

        {message && (
          <p
            className={`rounded-xl p-3 text-sm font-medium ${
              message.type === "ok"
                ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50 sm:w-auto cursor-pointer"
        >
          {saving ? "שומר..." : "שמור הגדרות"}
        </button>
      </form>
    </main>
  );
}
