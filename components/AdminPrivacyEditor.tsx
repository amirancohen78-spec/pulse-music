"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function AdminPrivacyEditor() {
  const [title, setTitle] = useState("מדיניות פרטיות");
  const [contactEmail, setContactEmail] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadSettings() {
      const { data } = await supabase
        .from("site_settings")
        .select("*")
        .eq("id", "privacy_policy")
        .single();

      if (data) {
        setTitle(data.title || "מדיניות פרטיות");
        setContactEmail(data.contact_email || "");
        setContent(data.content || "");
      }
      setLoading(false);
    }
    loadSettings();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const { error } = await supabase.from("site_settings").upsert({
      id: "privacy_policy",
      title,
      contact_email: contactEmail,
      content,
      updated_at: new Date().toISOString(),
    });

    setSaving(false);
    if (error) {
      setMessage("שגיאה בשמירה: " + error.message);
    } else {
      setMessage("✅ מדיניות הפרטיות עודכנה בהצלחה!");
    }
  }

  if (loading)
    return <div className="text-zinc-400 text-sm">טוען הגדרות מדיניות...</div>;

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 space-y-4 text-right"
      dir="rtl"
    >
      <h2 className="text-xl font-bold text-white">
        עריכת מדיניות פרטיות האתר
      </h2>

      <div>
        <label className="block text-sm text-zinc-400 mb-1">כותרת העמוד</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-white"
        />
      </div>

      <div>
        <label className="block text-sm text-zinc-400 mb-1">
          מייל ליצירת קשר ומחיקת נתונים
        </label>
        <input
          type="email"
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-white"
          dir="ltr"
        />
      </div>

      <div>
        <label className="block text-sm text-zinc-400 mb-1">
          תוכן מדיניות הפרטיות
        </label>
        <textarea
          rows={10}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4 text-white leading-relaxed"
          placeholder="הכנס כאן את טקסט מדיניות הפרטיות..."
        />
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-emerald-500 px-6 py-2.5 font-bold text-black hover:bg-emerald-400 transition disabled:opacity-50"
        >
          {saving ? "שומר..." : "שמור מדיניות פרטיות"}
        </button>
        {message && (
          <span className="text-sm font-medium text-emerald-400">
            {message}
          </span>
        )}
      </div>
    </form>
  );
}
