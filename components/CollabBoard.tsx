"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  Handshake,
  Plus,
  Trash2,
  ExternalLink,
  MessageCircle,
  Music,
  Loader2,
} from "lucide-react";

interface CollabPost {
  id: string;
  artist_id: string;
  artist_name: string;
  artist_slug: string;
  role_needed: string;
  genre?: string | null;
  description: string;
  contact_info: string;
  created_at: string;
}

interface CollabBoardProps {
  artistId: string;
  artistName: string;
  artistSlug: string;
}

export const CollabBoard: React.FC<CollabBoardProps> = ({
  artistId,
  artistName,
  artistSlug,
}) => {
  const [posts, setPosts] = useState<CollabPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [roleNeeded, setRoleNeeded] = useState("מפיק מוזיקלי / מעבד");
  const [genre, setGenre] = useState("");
  const [description, setDescription] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadPosts = async () => {
    const { data } = await supabase
      .from("artist_collabs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);
    setPosts((data as CollabPost[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    supabase
      .from("artist_collabs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30)
      .then(({ data }) => {
        if (active) {
          setPosts((data as CollabPost[]) || []);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !contactInfo.trim()) return;
    setSubmitting(true);

    const { error } = await supabase.from("artist_collabs").insert({
      artist_id: artistId,
      artist_name: artistName,
      artist_slug: artistSlug,
      role_needed: roleNeeded,
      genre: genre.trim() || null,
      description: description.trim(),
      contact_info: contactInfo.trim(),
    });

    setSubmitting(false);
    if (!error) {
      setDescription("");
      setGenre("");
      setShowForm(false);
      await loadPosts();
    } else {
      alert("שגיאה בפרסום ההצעה: " + error.message);
    }
  };

  const handleDelete = async (id: string) => {
    await supabase.from("artist_collabs").delete().eq("id", id);
    await loadPosts();
  };
  return (
    <div
      dir="rtl"
      className="p-5 rounded-3xl bg-zinc-900 border border-indigo-500/30 space-y-5 text-right"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 mb-1.5">
            <Handshake className="w-3.5 h-3.5" />
            <span>Collab Board • קהילת יוצרים</span>
          </span>
          <h3 className="text-lg font-extrabold text-white">
            לוח שיתופי פעולה וחיבורים בין מוזיקאים
          </h3>
          <p className="text-xs text-zinc-400">
            מחפשים מפיק, כותב מילים, זמר אורח או נגן להקלטות? פרסמו מודעה או
            התחברו ליוצרים במערכת.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs cursor-pointer shadow-lg"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? "סגור טופס" : "פרסם הצעת שיתוף פעולה"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handlePublish}
          className="p-4 rounded-2xl bg-zinc-950 border border-indigo-500/40 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                את מי אני מחפש/ת?
              </label>
              <select
                value={roleNeeded}
                onChange={(e) => setRoleNeeded(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              >
                <option value="מפיק מוזיקלי / מעבד">מפיק מוזיקלי / מעבד</option>
                <option value="כותב/ת מילים">כותב/ת מילים</option>
                <option value="מלחין/ה">מלחין/ה</option>
                <option value="זמר/ת לדואט או אירוח">
                  זמר/ת לדואט או אירוח
                </option>
                <option value="נגן/ית אולפן">נגן/ית אולפן</option>
                <option value="אחר">אחר</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                סגנון מוזיקלי / ז׳אנר
              </label>
              <input
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="לדוגמה: פופ ישראלי, היפ-הופ, רוק, ים תיכוני..."
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              פרטי הפרויקט / מה מחפשים בדיוק
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="לדוגמה: יש לי סקיצה של שיר שקט לפסנתר, מחפש מפיק שייתן לו עיבוד מודרני..."
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              required
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="טלפון לוואטסאפ / אינסטגרם / מייל ליצירת קשר..."
              className="flex-1 min-w-[220px] px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs cursor-pointer disabled:opacity-50"
            >
              {submitting ? "מפרסם..." : "פרסם בלוח היוצרים"}
            </button>
          </div>
        </form>
      )}
      {loading ? (
        <div className="py-6 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        </div>
      ) : posts.length === 0 ? (
        <div className="p-6 rounded-2xl bg-zinc-950/60 border border-zinc-800 text-center text-xs text-zinc-400">
          עדיין אין הצעות פתוחות בלוח. היו הראשונים לפרסם חיפוש לשיתוף פעולה! 🎶
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {posts.map((post) => {
            const isMine = post.artist_id === artistId;
            return (
              <div
                key={post.id}
                className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-bold">
                        מחפש/ת: {post.role_needed}
                      </span>
                      {post.genre && (
                        <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-[10px] text-zinc-300">
                          {post.genre}
                        </span>
                      )}
                    </div>

                    {isMine && (
                      <button
                        type="button"
                        onClick={() => handleDelete(post.id)}
                        className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                        title="מחק מודעה"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-zinc-200 leading-relaxed">
                    {post.description}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <Link
                    href={`/${post.artist_slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 font-bold text-emerald-400 hover:underline"
                  >
                    <Music className="w-3 h-3" />
                    <span>{post.artist_name}</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>

                  <span
                    dir="ltr"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 font-semibold"
                  >
                    <MessageCircle className="w-3 h-3 text-indigo-400" />
                    <span>{post.contact_info}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
