"use client";

import { useState } from "react";
import { Copy, Check, MessageCircle } from "lucide-react";

interface SocialCopyGeneratorProps {
  artistName: string;
  artistSlug: string;
  targetAudience: string;
  hookTitle?: string;
}

export default function SocialCopyGenerator({
  artistName,
  artistSlug,
  targetAudience,
  hookTitle,
}: SocialCopyGeneratorProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://vercel.app";

  const artistLink = `${origin}/${artistSlug}`;

  const posts = [
    {
      id: "tiktok",
      platform: "תיאור מוכן ל-TikTok / Reels",
      text: `${hookTitle ? `״${hookTitle}״ 🔥\n` : ""}הקטע החדש של ${artistName} כבר כאן! תגידו לי בתגובות מה חשבתם 👇\nלהאזנה מלאה בכל הפלטפורמות כנסו לקישור בביו: ${artistLink}\n#מוזיקהישראלית #שירחדש #טיקטוקישראל #${artistName.replace(/\s+/g, "")}`,
    },
    {
      id: "whatsapp",
      platform: "הודעת WhatsApp אישית למעריצים",
      text: `היי חברים! 🎵 מתרגש לשתף אתכם במוזיקה החדשה של ${artistName}.\nמוזמנים להאזין, לסמן לייק ולהגיב ישירות בעמוד הרשמי:\n${artistLink}`,
    },
    {
      id: "story",
      platform: "טקסט לסטורי ב-Instagram",
      text: `הסאונד החדש של ${artistName} באוויר! 🎧✨\nמותאם במיוחד בשביל: ${targetAudience}\nלחצו על הלינק להאזנה עכשיו 👆\n${artistLink}`,
    },
  ];

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="p-4 rounded-2xl bg-zinc-950 border border-purple-500/30 space-y-3">
      <div className="flex items-center gap-2">
        <MessageCircle className="w-4 h-4 text-purple-400" />
        <h4 className="text-sm font-bold text-white">
          פוסטים וכיתובים מוכנים להעתקה (Copy-Paste) לשיווק מיידי
        </h4>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {posts.map((post) => (
          <div
            key={post.id}
            className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-purple-300">
                {post.platform}
              </div>
              <p className="text-[11px] text-zinc-300 whitespace-pre-line leading-relaxed">
                {post.text}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(post.id, post.text)}
              className="w-full py-2 px-3 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              {copiedKey === post.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">הטקסט הועתק!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>העתק פוסט מוכן</span>
                </>
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
