"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Radio,
  Flame,
  HeartHandshake,
  Send,
  Settings,
  RotateCcw,
} from "lucide-react";

interface SongRequest {
  id: string;
  song_title: string;
  votes_count: number;
}

export default function LiveGigMode({
  artistSlug,
  artistUserId,
  existingSongs = [],
}: {
  artistSlug: string;
  artistUserId?: string;
  existingSongs?: string[];
}) {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [welcomeMsg, setWelcomeMsg] = useState(
    "אנחנו על הבמה עכשיו! תצביעו לשיר הבא שתרצו לשמוע 🎸",
  );
  const [tipUrl, setTipUrl] = useState("");
  const [requests, setRequests] = useState<SongRequest[]>([]);
  const [customSong, setCustomSong] = useState("");
  const [votedSongs, setVotedSongs] = useState<string[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [saving, setSaving] = useState(false);

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const isOwner = Boolean(
    currentUserId &&
    (currentUserId === artistUserId || userEmail === "amirancohen78@gmail.com"),
  );
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
      setUserEmail(data.user?.email || null);
    });

    void loadGigData();
    const interval = setInterval(() => void loadRequests(), 8000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistSlug]);

  async function loadGigData() {
    const { data: gig } = await supabase
      .from("live_gigs")
      .select("*")
      .eq("artist_slug", artistSlug)
      .maybeSingle();

    if (gig) {
      setIsLive(Boolean(gig.is_live));
      if (gig.welcome_message) setWelcomeMsg(gig.welcome_message);
      if (gig.tip_url) setTipUrl(gig.tip_url);
    }
    void loadRequests();
  }

  async function loadRequests() {
    const { data } = await supabase
      .from("live_song_requests")
      .select("*")
      .eq("artist_slug", artistSlug)
      .order("votes_count", { ascending: false });

    setRequests(data || []);
  }
  async function handleSaveSettings(nextLiveState?: boolean) {
    if (!currentUserId) return;
    setSaving(true);
    const liveVal = typeof nextLiveState === "boolean" ? nextLiveState : isLive;

    const { error } = await supabase.from("live_gigs").upsert({
      artist_slug: artistSlug,
      user_id: currentUserId,
      is_live: liveVal,
      welcome_message: welcomeMsg.trim(),
      tip_url: tipUrl.trim(),
      updated_at: new Date().toISOString(),
    });

    setSaving(false);
    if (!error) {
      setIsLive(liveVal);
      setShowSettings(false);
    }
  }

  async function handleVoteSong(title: string) {
    const cleanTitle = title.trim();
    if (!cleanTitle || votedSongs.includes(cleanTitle)) return;

    setVotedSongs((prev) => [...prev, cleanTitle]);
    const existing = requests.find(
      (r) => r.song_title.toLowerCase() === cleanTitle.toLowerCase(),
    );

    if (existing) {
      await supabase
        .from("live_song_requests")
        .update({ votes_count: existing.votes_count + 1 })
        .eq("id", existing.id);
    } else {
      await supabase.from("live_song_requests").insert({
        artist_slug: artistSlug,
        song_title: cleanTitle,
        votes_count: 1,
      });
    }
    setCustomSong("");
    void loadRequests();
  }

  async function handleResetRequests() {
    if (!confirm("לאפס את כל בקשות השירים לקראת ההופעה הבאה?")) return;
    await supabase
      .from("live_song_requests")
      .delete()
      .eq("artist_slug", artistSlug);
    setRequests([]);
    setVotedSongs([]);
  }

  if (!isLive && !isOwner) return null;

  return (
    <section
      dir="rtl"
      className={`my-6 rounded-3xl border p-6 shadow-2xl transition ${
        isLive
          ? "border-rose-500/50 bg-gradient-to-br from-rose-950/40 via-zinc-900 to-zinc-950"
          : "border-zinc-800 bg-zinc-900/70"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-3 w-3 rounded-full ${
              isLive ? "bg-rose-500 animate-ping" : "bg-zinc-600"
            }`}
          />
          <h2 className="text-lg sm:text-xl font-black text-white">
            {isLive
              ? "מצב הופעה חיה פעיל עכשיו! 🎤"
              : "מצב הופעה חיה (כבוי כרגע)"}
          </h2>
        </div>

        {isOwner && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSaveSettings(!isLive)}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer transition ${
                isLive
                  ? "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                  : "bg-rose-600 text-white hover:bg-rose-500 shadow-lg shadow-rose-500/20"
              }`}
            >
              {isLive ? "סיים הופעה חיה" : "עלה לשידור הופעה חיה 🔴"}
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
              title="הגדרות הופעה וטיפ"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* הגדרות לאמן */}
      {isOwner && showSettings && (
        <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              הודעה לקהל בהופעה
            </label>
            <input
              type="text"
              value={welcomeMsg}
              onChange={(e) => setWelcomeMsg(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              קישור לטיפ דיגיטלי (Bit / PayBox - אופציונלי)
            </label>
            <input
              type="url"
              dir="ltr"
              placeholder="https://bitpay.co.il..."
              value={tipUrl}
              onChange={(e) => setTipUrl(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveSettings()}
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
            >
              {saving ? "שומר..." : "שמור הגדרות הופעה"}
            </button>
            {requests.length > 0 && (
              <button
                type="button"
                onClick={() => void handleResetRequests()}
                className="inline-flex items-center gap-1 text-xs text-rose-400 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>אפס הצבעות קהל</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* תצוגה לקהל כשהמצב חי */}
      {isLive && (
        <div className="mt-5 space-y-5">
          <p className="text-sm text-rose-100 font-medium">{welcomeMsg}</p>

          {tipUrl && (
            <a
              href={tipUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 px-5 py-3 text-sm font-black text-zinc-950 shadow-lg shadow-emerald-500/20 transition"
            >
              <HeartHandshake className="w-5 h-5" />
              <span>פרגנו לאמן בטיפ מהיר (Bit / PayBox) 💸</span>
            </a>
          )}

          {/* הצבעה לשיר מהרשימה של האמן */}
          {existingSongs.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-zinc-400 block">
                בחרו שיר מהרפרטואר של האמן:
              </span>
              <div className="flex flex-wrap gap-2">
                {existingSongs.map((song) => {
                  const alreadyVoted = votedSongs.includes(song);
                  return (
                    <button
                      key={song}
                      type="button"
                      disabled={alreadyVoted}
                      onClick={() => void handleVoteSong(song)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        alreadyVoted
                          ? "bg-rose-500/30 text-rose-200 border border-rose-500/40"
                          : "bg-zinc-800 hover:bg-zinc-700 text-white"
                      }`}
                    >
                      {alreadyVoted ? `✓ הצבעת ל-${song}` : `+ ${song}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* בקשת שיר חופשית מהקהל */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleVoteSong(customSong);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="הציעו שיר שתרצו שננגן עכשיו..."
              value={customSong}
              onChange={(e) => setCustomSong(e.target.value)}
              className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>בקש שיר</span>
            </button>
          </form>

          {/* לוח תוצאות חי */}
          {requests.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Radio className="w-4 h-4" />
                <span>השירים המבוקשים ביותר כרגע בקהל:</span>
              </div>
              <div className="space-y-2">
                {requests.map((req, idx) => (
                  <div
                    key={req.id}
                    onClick={() => void handleVoteSong(req.song_title)}
                    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 px-4 py-2.5 hover:border-rose-500/40 cursor-pointer transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-black text-rose-400">
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-bold text-white">
                        {req.song_title}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs font-extrabold text-rose-300">
                      <Flame className="w-3.5 h-3.5" />
                      {req.votes_count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
