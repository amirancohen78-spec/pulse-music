"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase"; // ודא שהנתיב לקובץ ה-supabase שלך תואם

export default function PrivacyPolicy() {
  const [data, setData] = useState({
    title: "",
    content: "",
    contact_email: "",
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPrivacy() {
      const { data: settings } = await supabase
        .from("site_settings")
        .select("*")
        .eq("id", "privacy_policy")
        .single();

      if (settings) setData(settings);
      setLoading(false);
    }
    fetchPrivacy();
  }, []);

  if (loading) return <div className="p-8 text-center">טוען...</div>;

  return (
    <div className="max-w-3xl mx-auto p-6 text-right" dir="rtl">
      <h1 className="text-3xl font-bold mb-6">
        {data.title || "מדיניות פרטיות"}
      </h1>
      <div className="whitespace-pre-line leading-relaxed text-gray-200 mb-6">
        {data.content}
      </div>
      {data.contact_email && (
        <p className="text-sm text-gray-400">
          ליצירת קשר בנושא פרטיות:{" "}
          <a href={`mailto:${data.contact_email}`} className="underline">
            {data.contact_email}
          </a>
        </p>
      )}
    </div>
  );
}
