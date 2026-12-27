"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function PrivacyPolicy() {
  const [data, setData] = useState({
    title: "מדיניות פרטיות",
    content: "",
    contact_email: "",
  });
  const [lang, setLang] = useState<"he" | "en">("he");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPrivacy() {
      const { data: settings, error } = await supabase
        .from("site_settings")
        .select("*")
        .eq("id", "privacy_policy")
        .single();

      if (!error && settings) {
        setData(settings);
      }
      setLoading(false);
    }
    fetchPrivacy();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        טוען מדיניות פרטיות...
      </div>
    );
  }

  // פיצול אוטומטי בין עברית לאנגלית לפי המפריד ---EN---
  const parts = (data.content || "").split("---EN---");
  const hebrewContent = parts[0]?.trim() || "";
  const englishContent = parts[1]?.trim() || "";
  const hasEnglish = Boolean(englishContent);

  const isEn = lang === "en" && hasEnglish;

  return (
    <div
      className="min-h-screen py-12 px-4 sm:px-6 lg:px-8"
      dir={isEn ? "ltr" : "rtl"}
    >
      <div className="max-w-3xl mx-auto bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-10 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-zinc-800 pb-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            {isEn ? "Privacy Policy – Pulse Music" : data.title}
          </h1>

          {hasEnglish && (
            <div className="flex items-center gap-1 bg-zinc-800 p-1 rounded-xl border border-zinc-700">
              <button
                onClick={() => setLang("he")}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  !isEn
                    ? "bg-emerald-500 text-black font-bold"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                עברית
              </button>
              <button
                onClick={() => setLang("en")}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  isEn
                    ? "bg-emerald-500 text-black font-bold"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                English
              </button>
            </div>
          )}
        </div>

        <div
          className={`whitespace-pre-line leading-relaxed text-gray-300 space-y-4 mb-8 ${
            isEn ? "text-left" : "text-right"
          }`}
        >
          {isEn
            ? englishContent
            : hebrewContent || "טרם הוזן תוכן למדיניות הפרטיות."}
        </div>

        {data.contact_email && (
          <div
            className={`pt-6 border-t border-zinc-800 text-sm text-gray-400 ${
              isEn ? "text-left" : "text-right"
            }`}
          >
            {isEn
              ? "For privacy inquiries or data deletion requests, contact us at: "
              : "ליצירת קשר בנושא פרטיות ומחיקת מידע: "}
            <a
              href={`mailto:${data.contact_email}`}
              className="text-emerald-400 hover:text-emerald-300 underline"
              dir="ltr"
            >
              {data.contact_email}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
