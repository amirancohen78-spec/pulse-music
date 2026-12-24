"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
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
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const activeCode = selectedCode || campaigns[0]?.code || "";
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://vercel.app";

  const trackingUrl = activeCode
    ? `${origin}/${artistSlug}?c=${activeCode}`
    : `${origin}/${artistSlug}`;

  useEffect(() => {
    QRCode.toDataURL(trackingUrl, {
      width: 360,
      margin: 2,
      color: {
        dark: "#09090b",
        light: "#ffffff",
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error("QR generation failed:", err));
  }, [trackingUrl]);

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `qr-${artistSlug}-${activeCode || "direct"}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* כרטיס מחולל QR להדפסה */}
      <div className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 shrink-0 text-emerald-400" />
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
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
          >
            <option value="">קישור ישיר לעמוד האמן (ללא קמפיין)</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.code}>
                {c.source} — {c.hook_label || c.code}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col items-center gap-4 pt-2 sm:flex-row sm:items-center">
          <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl bg-white p-2 shadow-md">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt="QR Code"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-[11px] text-zinc-500">טוען...</span>
            )}
          </div>

          <div className="flex w-full min-w-0 flex-1 flex-col gap-2">
            <div
              dir="ltr"
              className="w-full truncate rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-[11px] text-zinc-400"
            >
              {trackingUrl}
            </div>
            <button
              type="button"
              disabled={!qrDataUrl}
              onClick={handleDownloadQr}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>הורד תמונת QR (PNG)</span>
            </button>
          </div>
        </div>
      </div>

      {/* כרטיס ייצוא מעריצים ל-CSV */}
      <div className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-400" />
            <h3 className="text-base font-bold text-white">
              ייצוא רשימת מעריצים ({fanLeads.length})
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-zinc-400">
            הורד את כל מספרי הטלפון וכתובות המייל שנאספו בעמוד האמן לקובץ CSV
            הנפתח ישירות ב-Excel או ב-Google Sheets לצורך שליחת עדכונים והזמנות
            להופעות.
          </p>
        </div>

        <button
          type="button"
          disabled={fanLeads.length === 0}
          onClick={handleExportCsv}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-xs font-bold text-white transition hover:bg-zinc-700 disabled:opacity-40"
        >
          <Download className="h-4 w-4 shrink-0 text-emerald-400" />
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
