"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Archive,
  RotateCcw,
  Trash2,
  Edit3,
  Save,
  X,
  Music,
  Flame,
  Loader2,
} from "lucide-react";

interface ArchivedTrack {
  id: string;
  title: string;
  audio_url: string;
  lyricist?: string | null;
  composer?: string | null;
}

interface ArchivedVariant {
  id: string;
  title: string;
  audio_url: string;
  variant_index: number;
}

interface ArchivedCampaign {
  id: string;
  title: string;
  slug: string;
}

export const ArchiveManager: React.FC<{
  artistId: string;
  onRestored?: () => void;
}> = ({ artistId, onRestored }) => {
  const [tracks, setTracks] = useState<ArchivedTrack[]>([]);
  const [variants, setVariants] = useState<ArchivedVariant[]>([]);
  const [campaigns, setCampaigns] = useState<ArchivedCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [editingItem, setEditingItem] = useState<{
    type: "track" | "variant" | "campaign";
    id: string;
    title: string;
  } | null>(null);

  const fetchArchived = async () => {
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [{ data: trk }, { data: cmp }] = await Promise.all([
      supabase
        .from("artist_tracks")
        .select("id, title, audio_url, lyricist, composer")
        .eq("artist_id", artistId)
        .eq("is_archived", true)
        .order("created_at", { ascending: false }),
      user?.id
        ? supabase
            .from("campaigns")
            .select("id, title, slug")
            .eq("user_id", user.id)
            .eq("is_archived", true)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

    const { data: vrn } = await supabase
      .from("track_variants")
      .select("id, title, audio_url, variant_index")
      .eq("is_archived", true)
      .order("created_at", { ascending: false });

    setTracks((trk as ArchivedTrack[]) || []);
    setCampaigns((cmp as ArchivedCampaign[]) || []);
    setVariants((vrn as ArchivedVariant[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [{ data: trk }, { data: cmp }, { data: vrn }] = await Promise.all([
        supabase
          .from("artist_tracks")
          .select("id, title, audio_url, lyricist, composer")
          .eq("artist_id", artistId)
          .eq("is_archived", true)
          .order("created_at", { ascending: false }),
        user?.id
          ? supabase
              .from("campaigns")
              .select("id, title, slug")
              .eq("user_id", user.id)
              .eq("is_archived", true)
              .order("created_at", { ascending: false })
          : Promise.resolve({ data: [] }),
        supabase
          .from("track_variants")
          .select("id, title, audio_url, variant_index")
          .eq("is_archived", true)
          .order("created_at", { ascending: false }),
      ]);

      if (!active) return;
      setTracks((trk as ArchivedTrack[]) || []);
      setCampaigns((cmp as ArchivedCampaign[]) || []);
      setVariants((vrn as ArchivedVariant[]) || []);
      setLoading(false);
    }
    init();
    return () => {
      active = false;
    };
  }, [artistId]);
  const handleRestore = async (
    type: "track" | "variant" | "campaign",
    id: string,
  ) => {
    setBusyId(id);
    const table =
      type === "track"
        ? "artist_tracks"
        : type === "variant"
          ? "track_variants"
          : "campaigns";

    const { error } = await supabase
      .from(table)
      .update({ is_archived: false })
      .eq("id", id);

    setBusyId(null);
    if (!error) {
      await fetchArchived();
      onRestored?.();
    }
  };

  const handlePermanentDelete = async (
    type: "track" | "variant" | "campaign",
    id: string,
    title: string,
  ) => {
    if (!window.confirm(`למחוק לצמיתות את "${title}"? לא ניתן יהיה לשחזר.`))
      return;

    setBusyId(id);
    const table =
      type === "track"
        ? "artist_tracks"
        : type === "variant"
          ? "track_variants"
          : "campaigns";

    const { error } = await supabase.from(table).delete().eq("id", id);
    setBusyId(null);
    if (!error) {
      await fetchArchived();
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.title.trim()) return;
    setBusyId(editingItem.id);

    const table =
      editingItem.type === "track"
        ? "artist_tracks"
        : editingItem.type === "variant"
          ? "track_variants"
          : "campaigns";

    const { error } = await supabase
      .from(table)
      .update({ title: editingItem.title.trim() })
      .eq("id", editingItem.id);

    setBusyId(null);
    if (!error) {
      setEditingItem(null);
      await fetchArchived();
    }
  };
  const totalCount = tracks.length + variants.length + campaigns.length;

  return (
    <div
      dir="rtl"
      className="p-5 rounded-3xl bg-zinc-900 border border-amber-500/30 space-y-6 text-right"
    >
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 mb-1.5">
            <Archive className="w-3.5 h-3.5" />
            <span>ארכיון תוכן מוסתר</span>
          </span>
          <h2 className="text-xl font-extrabold text-white">
            שירים וקמפיינים בארכיון ({totalCount})
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            פריטים כאן מוסתרים לחלוטין מעמוד האמן הציבורי. ניתן לערוך, לשחזר או
            למחוק לצמיתות.
          </p>
        </div>
      </div>

      {editingItem && (
        <form
          onSubmit={handleSaveEdit}
          className="p-4 rounded-2xl bg-zinc-950 border border-emerald-500/40 flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            required
            value={editingItem.title}
            onChange={(e) =>
              setEditingItem({ ...editingItem, title: e.target.value })
            }
            className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
          />
          <button
            type="submit"
            disabled={busyId === editingItem.id}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>שמור שם</span>
          </button>
          <button
            type="button"
            onClick={() => setEditingItem(null)}
            className="p-2 rounded-xl bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </form>
      )}

      {loading ? (
        <div className="py-8 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
        </div>
      ) : totalCount === 0 ? (
        <div className="p-8 rounded-2xl bg-zinc-950/60 border border-zinc-800 text-center text-xs text-zinc-400">
          הארכיון שלך ריק כרגע. כל שיר או קמפיין שתעביר לארכיון מעמוד האמן יופיע
          כאן.
        </div>
      ) : (
        <div className="space-y-5">
          {tracks.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5" />
                <span>שירים מגלריית האמן ({tracks.length})</span>
              </h3>
              {tracks.map((t) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="font-bold text-sm text-white">
                    {t.title}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingItem({
                          type: "track",
                          id: t.id,
                          title: t.title,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>ערוך</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => handleRestore("track", t.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>שחזר</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() =>
                        handlePermanentDelete("track", t.id, t.title)
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>מחק לצמיתות</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {(variants.length > 0 || campaigns.length > 0) && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-purple-400 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" />
                <span>
                  קמפיינים וגרסאות הצבעה ({variants.length + campaigns.length})
                </span>
              </h3>
              {campaigns.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="font-bold text-sm text-white">
                    קמפיין: {c.title}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingItem({
                          type: "campaign",
                          id: c.id,
                          title: c.title,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>ערוך</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => handleRestore("campaign", c.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>שחזר</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() =>
                        handlePermanentDelete("campaign", c.id, c.title)
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>מחק לצמיתות</span>
                    </button>
                  </div>
                </div>
              ))}
              {variants.map((v) => (
                <div
                  key={v.id}
                  className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="font-bold text-sm text-white">
                    #{v.variant_index} {v.title}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingItem({
                          type: "variant",
                          id: v.id,
                          title: v.title,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>ערוך</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === v.id}
                      onClick={() => handleRestore("variant", v.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>שחזר</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === v.id}
                      onClick={() =>
                        handlePermanentDelete("variant", v.id, v.title)
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>מחק לצמיתות</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
