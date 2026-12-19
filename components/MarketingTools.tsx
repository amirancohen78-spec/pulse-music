"use client";

import { useState } from "react";
import { QrCode, Download, FileSpreadsheet } from "lucide-react";

interface CampaignOption {
  id: string;
  code: string;
  source: string;
  hook_label: string | null;
}

interface FanLeadItem {
  id: string;
  contact: string;
  created_at?: string;
}

interface MarketingToolsProps {
  artistSlug: string;
  campaigns: CampaignOption[];
  fanLeads: FanLeadItem[];
}

export default function MarketingTools({
  artistSlug,
  campaigns,
  fanLeads,
}: MarketingToolsProps) {
  const [selectedCode, setSelectedCode] = useState<string>(
    campaigns[0]?.code || "",
  );

  const activeCode = selectedCode || campaigns[0]?.code || "";
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://vercel.app";

  const trackingUrl = activeCode
    ? `${origin}/${artistSlug}?c=${activeCode}`
    : `${origin}/${artistSlug}`;

  const qrImageUrl = `https://qrserver.com{encodeURIComponent(
    trackingUrl
  )}`;

  const handleDownloadQr = async () => {
    const res = await fetch(qrImageUrl);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qr-${artistSlug}-${activeCode || "direct"}.png`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (fanLeads.length === 0) return;
    const csvRows = [
      ["Contact", "Registered At"].join(","),
      ...fanLeads.map((lead) =>
        [
          `"${lead.contact.replace(/"/g, '""')}"`,
          `"${lead.created_at || new Date().toISOString()}"`,
        ].join(","),
      ),
    ];
    const blob = new Blob(["\uFEFF" + csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fans-${artistSlug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* כרטיס מחולל QR להדפסה */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">
              מחולל קוד QR להופעות ופוסטרים
            </h3>
          </div>
          <p className="text-xs text-zinc-400">
            בחר קמפיין והורד קוד QR לסריקה מהירה שמודדת כניסות בזמן אמת:
          </p>

          <select
            value={activeCode}
            onChange={(e) => setSelectedCode(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
          >
            <option value="">קישור ישיר לעמוד האמן (ללא קמפיין)</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.code}>
                {c.source} — {c.hook_label || c.code}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2">
          <div className="p-2 bg-white rounded-xl shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrImageUrl}
              alt="QR Code"
              className="w-24 h-24 object-contain"
            />
          </div>
          <div className="space-y-2 flex-1">
            <div
              dir="ltr"
              className="text-[11px] text-zinc-400 bg-zinc-950 p-2 rounded-lg truncate"
            >
              {trackingUrl}
            </div>
            <button
              type="button"
              onClick={handleDownloadQr}
              className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>הורד תמונת QR (PNG)</span>
            </button>
          </div>
        </div>
      </div>

      {/* כרטיס ייצוא מעריצים ל-CSV */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">
              ייצוא רשימת מעריצים ({fanLeads.length})
            </h3>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            הורד את כל מספרי הטלפון וכתובות המייל שנאספו בעמוד האמן לקובץ CSV
            הנפתח ישירות ב-Excel או ב-Google Sheets לצורך שליחת עדכונים והזמנות
            להופעות.
          </p>
        </div>

        <button
          type="button"
          disabled={fanLeads.length === 0}
          onClick={handleExportCsv}
          className="w-full py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-40"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span>
            {fanLeads.length === 0
              ? "אין עדיין מעריצים לייצוא"
              : `ייצא ${fanLeads.length} מעריצים לקובץ Excel (CSV)`}
          </span>
        </button>
      </div>
    </div>
  );
}
