"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Heart, MessageSquare, Send, Trash2 } from "lucide-react";

interface CommentItem {
  id: string;
  fan_name: string;
  comment_text: string;
  created_at: string;
}

interface FanInteractionsProps {
  artistId: string;
  isOwner?: boolean;
}

export default function FanInteractions({
  artistId,
  isOwner = false,
}: FanInteractionsProps) {
  const [likesCount, setLikesCount] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [fanName, setFanName] = useState("");
  const [commentText, setCommentText] = useState("");
  const [sending, setSending] = useState(false);

  const loadInteractions = async () => {
    const { data } = await supabase
      .from("artist_interactions")
      .select("id, type, fan_name, comment_text, created_at")
      .eq("artist_id", artistId)
      .order("created_at", { ascending: false });

    if (data) {
      setLikesCount(data.filter((item) => item.type === "like").length);
      setComments(
        data.filter(
          (item) => item.type === "comment" && item.comment_text,
        ) as CommentItem[],
      );
    }
  };

  useEffect(() => {
    let active = true;

    supabase
      .from("artist_interactions")
      .select("id, type, fan_name, comment_text, created_at")
      .eq("artist_id", artistId)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (!active) return;
        const likedStorage =
          typeof window !== "undefined" &&
          localStorage.getItem(`liked_${artistId}`);
        if (likedStorage) setHasLiked(true);

        if (data) {
          setLikesCount(data.filter((item) => item.type === "like").length);
          setComments(
            data.filter(
              (item) => item.type === "comment" && item.comment_text,
            ) as CommentItem[],
          );
        }
      });

    return () => {
      active = false;
    };
  }, [artistId]);

  const handleLike = async () => {
    if (hasLiked) return;
    setHasLiked(true);
    setLikesCount((prev) => prev + 1);
    if (typeof window !== "undefined") {
      localStorage.setItem(`liked_${artistId}`, "1");
    }
    await supabase.from("artist_interactions").insert({
      artist_id: artistId,
      type: "like",
    });
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || sending) return;
    setSending(true);

    await supabase.from("artist_interactions").insert({
      artist_id: artistId,
      type: "comment",
      fan_name: fanName.trim() || "מעריץ",
      comment_text: commentText.trim(),
    });

    setCommentText("");
    setSending(false);
    await loadInteractions();
  };

  const handleDeleteComment = async (id: string) => {
    await supabase.from("artist_interactions").delete().eq("id", id);
    await loadInteractions();
  };

  return (
    <div className="w-full rounded-2xl bg-zinc-900/80 border border-zinc-800 p-4 text-right space-y-4">
      {/* כפתור לייק + מונה */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
          <MessageSquare className="w-4 h-4 text-emerald-400" />
          <span>תגובות ופרגונים ({comments.length})</span>
        </span>

        <button
          type="button"
          onClick={handleLike}
          disabled={hasLiked}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
            hasLiked
              ? "bg-pink-500/20 text-pink-400 border border-pink-500/40"
              : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700"
          }`}
        >
          <Heart
            className={`w-3.5 h-3.5 ${hasLiked ? "fill-pink-400 text-pink-400" : ""}`}
          />
          <span>{hasLiked ? "אהבת!" : "אהבתי"}</span>
          <span className="px-1.5 py-0.5 rounded-full bg-zinc-950 text-[11px]">
            {likesCount}
          </span>
        </button>
      </div>

      {/* טופס כתיבת תגובה */}
      <form onSubmit={handleCommentSubmit} className="space-y-2">
        <input
          type="text"
          value={fanName}
          onChange={(e) => setFanName(e.target.value)}
          placeholder="השם שלך (אופציונלי)"
          className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
        />
        <div className="flex gap-2">
          <input
            type="text"
            required
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="כתבו תגובה לאמן על השיר..."
            className="flex-1 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
          />
          <button
            type="submit"
            disabled={sending || !commentText.trim()}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>שלח</span>
          </button>
        </div>
      </form>

      {/* רשימת תגובות */}
      {comments.length > 0 && (
        <div className="space-y-2 max-h-56 overflow-y-auto pt-1">
          {comments.map((c) => (
            <div
              key={c.id}
              className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800/80 flex items-start justify-between gap-2"
            >
              <div className="space-y-0.5">
                <div className="text-[11px] font-bold text-emerald-400">
                  {c.fan_name}
                </div>
                <p className="text-xs text-zinc-200 leading-relaxed">
                  {c.comment_text}
                </p>
              </div>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => handleDeleteComment(c.id)}
                  className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer shrink-0"
                  title="מחק תגובה"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
