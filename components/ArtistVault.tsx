"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Lock,
  Unlock,
  KeyRound,
  Settings,
  Upload,
  Sparkles,
} from "lucide-react";

interface VaultData {
  artist_slug: string;
  user_id: string;
  is_active: boolean;
  track_title: string;
  secret_code: string;
  audio_url: string;
  hint_text: string;
  unlocks_count: number;
}

export default function ArtistVault({
  artistSlug,
  artistUserId,
}: {
  artistSlug: string;
  artistUserId?: string;
}) {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [vault, setVault] = useState<VaultData | null>(null);

  // מצב פתיחה לקהל
  const [codeInput, setCodeInput] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // מצב עריכה לאמן
  const [showEditor, setShowEditor] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [trackTitle, setTrackTitle] = useState("הקלטה סודית מחדר החזרות");
  const [secretCode, setSecretCode] = useState("VIP2026");
  const [hintText, setHintText] = useState(
    "הזינו את הקוד הסודי מהסטורי או מההופעה כדי לפתוח!",
  );
  const [audioUrl, setAudioUrl] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const isOwner = Boolean(
    currentUserId &&
    (currentUserId === artistUserId || userEmail === "amirancohen78@gmail.com"),
  );

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
      setUserEmail(data.user?.email || null);
    });
    void loadVault();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistSlug]);

  async function loadVault() {
    const { data } = await supabase
      .from("artist_vault")
      .select("*")
      .eq("artist_slug", artistSlug)
      .maybeSingle();

    if (data) {
      const typed = data as VaultData;
      setVault(typed);
      setIsActive(typed.is_active);
      setTrackTitle(typed.track_title);
      setSecretCode(typed.secret_code);
      setHintText(typed.hint_text || "");
      setAudioUrl(typed.audio_url);
    }
  }
  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!vault) return;
    setErrorMsg("");

    if (
      codeInput.trim().toLowerCase() === vault.secret_code.trim().toLowerCase()
    ) {
      setIsUnlocked(true);
      await supabase
        .from("artist_vault")
        .update({ unlocks_count: (vault.unlocks_count || 0) + 1 })
        .eq("artist_slug", artistSlug);
    } else {
      setErrorMsg("הקוד שגוי – בדקו בסטורי או בהופעה של האמן!");
    }
  }

  async function handleSaveVault(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUserId) return;
    setSaving(true);

    let finalAudioUrl = audioUrl;

    if (audioFile) {
      const fileExt = audioFile.name.split(".").pop();
      const filePath = `vault/${currentUserId}/${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("demos")
        .upload(filePath, audioFile);

      if (uploadError) {
        alert("שגיאה בהעלאת הקובץ: " + uploadError.message);
        setSaving(false);
        return;
      }

      const { data: pub } = supabase.storage
        .from("demos")
        .getPublicUrl(filePath);
      finalAudioUrl = pub.publicUrl;
      setAudioUrl(finalAudioUrl);
    }

    const { error } = await supabase.from("artist_vault").upsert({
      artist_slug: artistSlug,
      user_id: currentUserId,
      is_active: isActive,
      track_title: trackTitle.trim(),
      secret_code: secretCode.trim(),
      hint_text: hintText.trim(),
      audio_url: finalAudioUrl,
      updated_at: new Date().toISOString(),
    });

    setSaving(false);
    if (!error) {
      setAudioFile(null);
      setShowEditor(false);
      void loadVault();
    }
  }

  if ((!vault || !vault.is_active) && !isOwner) return null;

  return (
    <section
      dir="rtl"
      className="my-6 rounded-3xl border border-amber-500/40 bg-gradient-to-br from-amber-950/30 via-zinc-900 to-zinc-950 p-6 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
            {isUnlocked || isOwner ? (
              <Unlock className="w-5 h-5" />
            ) : (
              <Lock className="w-5 h-5" />
            )}
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <span>כספת המעריצים הסודית</span>
              <Sparkles className="w-4 h-4 text-amber-400" />
            </h2>
            {vault && (
              <span className="text-xs text-amber-300/80">
                נפתחה {vault.unlocks_count || 0} פעמים על ידי מעריצים
              </span>
            )}
          </div>
        </div>

        {isOwner && (
          <button
            type="button"
            onClick={() => setShowEditor(!showEditor)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-zinc-950 transition cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>{showEditor ? "סגור הגדרות כספת" : "נהל כספת סודית"}</span>
          </button>
        )}
      </div>

      {/* טופס ניהול לאמן */}
      {isOwner && showEditor && (
        <form
          onSubmit={handleSaveVault}
          className="mb-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-3"
        >
          <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-amber-500 w-4 h-4"
            />
            <span>הפעל כספת סודית בעמוד האמן</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                שם ההקלטה הסודית
              </label>
              <input
                type="text"
                required
                value={trackTitle}
                onChange={(e) => setTrackTitle(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                קוד גישה סודי (לשיתוף בסטורי/הופעה)
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={secretCode}
                onChange={(e) => setSecretCode(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-amber-300 font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              רמז או הודעה לקהל
            </label>
            <input
              type="text"
              value={hintText}
              onChange={(e) => setHintText(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              העלאת קובץ אודיו סודי (MP3/WAV)
            </label>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-zinc-400 file:ml-3 file:rounded-lg file:border-0 file:bg-amber-500 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-black"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{saving ? "שומר ומעלה..." : "שמור הגדרות כספת"}</span>
          </button>
        </form>
      )}

      {/* תצוגת הכספת */}
      {vault && vault.is_active ? (
        isUnlocked || isOwner ? (
          <div className="rounded-2xl border border-amber-500/30 bg-zinc-950/90 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-amber-300">
                🔓 {vault.track_title}
              </span>
              {isOwner && (
                <span className="text-[11px] bg-zinc-800 px-2 py-0.5 rounded text-zinc-300 font-mono">
                  קוד: {vault.secret_code}
                </span>
              )}
            </div>
            {vault.audio_url ? (
              <audio
                controls
                src={vault.audio_url}
                className="w-full h-11 rounded-xl"
              />
            ) : (
              <p className="text-xs text-zinc-400">טרם הועלה קובץ שמע לכספת.</p>
            )}
          </div>
        ) : (
          <form onSubmit={handleUnlock} className="space-y-3">
            <p className="text-xs text-zinc-300">{vault.hint_text}</p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="w-4 h-4 text-amber-400 absolute right-3 top-2.5" />
                <input
                  type="text"
                  required
                  placeholder="הכנס קוד סודי..."
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  className="w-full rounded-xl border border-amber-500/30 bg-zinc-950 pr-9 pl-3 py-2 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-amber-500 hover:bg-amber-400 px-5 py-2 text-xs font-extrabold text-zinc-950 cursor-pointer transition"
              >
                פתח כספת
              </button>
            </div>
            {errorMsg && (
              <p className="text-xs text-rose-400 font-bold">{errorMsg}</p>
            )}
          </form>
        )
      ) : (
        isOwner && (
          <p className="text-xs text-zinc-400">
            הכספת כבויה כרגע. לחץ על &quot;נהל כספת סודית&quot; כדי להעלות הקלטה
            בלעדית ולהגדיר קוד למעריצים!
          </p>
        )
      )}
    </section>
  );
}
