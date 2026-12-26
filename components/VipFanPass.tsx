"use client";

import React, { useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Ticket,
  Sparkles,
  CheckCircle2,
  QrCode,
  Share2,
  UserPlus,
} from "lucide-react";

interface VipPassData {
  passCode: string;
  fanName: string;
  contact: string;
  issuedAt: string;
}

interface VipFanPassProps {
  artistId: string;
  artistName: string;
  artistSlug: string;
  accentHex?: string;
}

export const VipFanPass: React.FC<VipFanPassProps> = ({
  artistId,
  artistName,
  artistSlug,
  accentHex = "#10b981",
}) => {
  const [pass, setPass] = useState<VipPassData | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const saved = localStorage.getItem("pulse_vip_pass_" + artistId);
      return saved ? (JSON.parse(saved) as VipPassData) : null;
    } catch {
      return null;
    }
  });
  const [fanName, setFanName] = useState("");
  const [contact, setContact] = useState("");
  const [issuing, setIssuing] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleIssuePass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fanName.trim() || !contact.trim()) return;
    setIssuing(true);

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const passCode =
      "VIP-" + artistSlug.toUpperCase().slice(0, 6) + "-" + randomNum;

    await supabase.from("fan_leads").insert({
      artist_id: artistId,
      contact: fanName.trim() + " | " + contact.trim() + " (" + passCode + ")",
    });

    const newPass: VipPassData = {
      passCode,
      fanName: fanName.trim(),
      contact: contact.trim(),
      issuedAt: new Date().toLocaleDateString("he-IL"),
    };

    try {
      localStorage.setItem(
        "pulse_vip_pass_" + artistId,
        JSON.stringify(newPass),
      );
    } catch {
      // ignore
    }

    setPass(newPass);
    setIssuing(false);
  };

  const handleCopyInvite = () => {
    if (!pass) return;
    const shareUrl =
      window.location.origin +
      "/" +
      artistSlug +
      "?ref=" +
      encodeURIComponent(pass.fanName);
    void navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (pass) {
    const qrPayload =
      window.location.origin +
      "/" +
      artistSlug +
      "?vip=" +
      encodeURIComponent(pass.passCode);
    const qrImageUrl = "https://qrserver.com" + encodeURIComponent(qrPayload);

    return (
      <div
        dir="rtl"
        style={{ borderColor: accentHex + "55" }}
        className="w-full max-w-2xl mx-auto rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 border-2 p-6 shadow-2xl space-y-5 text-right"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Ticket className="w-5 h-5" style={{ color: accentHex }} />
            <span className="text-sm font-extrabold text-white">
              כרטיס מעריץ VIP רשמי • {artistName}
            </span>
          </div>
          <span
            style={{
              backgroundColor: accentHex + "20",
              color: accentHex,
              borderColor: accentHex + "45",
            }}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full border text-xs font-bold"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>חבר מועדון מאומת</span>
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-3 flex-1 text-center sm:text-right">
            <div>
              <span className="text-[11px] text-zinc-400 block">שם המעריץ</span>
              <strong className="text-xl font-black text-white">
                {pass.fanName}
              </strong>
            </div>

            <div>
              <span className="text-[11px] text-zinc-400 block">
                מספר כרטיס סידורי להופעות
              </span>
              <code
                dir="ltr"
                style={{ color: accentHex }}
                className="text-sm font-mono font-extrabold bg-zinc-900 px-3 py-1 rounded-lg border border-zinc-800 inline-block mt-0.5"
              >
                {pass.passCode}
              </code>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              הציגו קוד QR זה בכניסה להופעות של {artistName} לקבלת הטבות VIP,
              גישה מוקדמת והפתעות מיוחדות לחברי המועדון.
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col items-center gap-1.5 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrImageUrl}
              alt="VIP Fan QR Code"
              className="w-36 h-36 rounded-xl"
            />
            <span className="text-[10px] text-zinc-500 inline-flex items-center gap-1">
              <QrCode className="w-3 h-3" />
              <span>סריקת כניסה VIP</span>
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-500">
            הונפק בתאריך: {pass.issuedAt}
          </span>
          <button
            type="button"
            onClick={handleCopyInvite}
            style={{ backgroundColor: accentHex }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-zinc-950 font-extrabold text-xs cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>
              {copied ? "קישור השגריר הועתק ✓" : "העתק לינק שגריר אישי"}
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="w-full max-w-2xl mx-auto rounded-3xl bg-zinc-900/90 border border-zinc-800 p-6 shadow-xl space-y-4 text-right"
    >
      <div className="space-y-1">
        <span
          style={{
            backgroundColor: accentHex + "20",
            color: accentHex,
            borderColor: accentHex + "45",
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border mb-1"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>VIP FAN PASS • כרטיס מעריץ דיגיטלי</span>
        </span>
        <h3 className="text-lg font-extrabold text-white">
          הנפיקו כרטיס מעריץ VIP אישי עם קוד QR להופעות של {artistName}
        </h3>
        <p className="text-xs text-zinc-400">
          קבלו תג דיגיטלי ממוספר לנייד עם קוד QR אישי להטבות בהופעות, באלאנס
          וגישה מוקדמת לשירים חדשים.
        </p>
      </div>

      <form onSubmit={handleIssuePass} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            maxLength={40}
            value={fanName}
            onChange={(e) => setFanName(e.target.value)}
            placeholder="השם המלא שלך..."
            className="px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none"
          />
          <input
            type="text"
            required
            maxLength={60}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="אימייל או מספר וואטסאפ..."
            className="px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={issuing}
          style={{ backgroundColor: accentHex }}
          className="w-full py-3 rounded-xl text-zinc-950 font-extrabold text-xs inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
        >
          <UserPlus className="w-4 h-4" />
          <span>
            {issuing ? "מנפיק כרטיס VIP..." : "הנפק לי כרטיס מעריץ VIP + QR"}
          </span>
        </button>
      </form>
    </div>
  );
};
