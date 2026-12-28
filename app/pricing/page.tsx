"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Check, Crown, Sparkles, ArrowRight, Loader2 } from "lucide-react";

type PlanTier = "free" | "creator" | "pro";

export default function PricingPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [currentPlan, setCurrentPlan] = useState<PlanTier>("free");
  const [requestedPlan, setRequestedPlan] = useState<string | null>(null);
  const [updating, setUpdating] = useState<PlanTier | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setUserId(user.id);
      const { data } = await supabase
        .from("profiles")
        .select("plan_tier, requested_plan")
        .eq("id", user.id)
        .maybeSingle();
      if (data) {
        setCurrentPlan((data.plan_tier as PlanTier) || "free");
        setRequestedPlan(data.requested_plan || null);
      }
    });
  }, []);

  const handleSelectPlan = async (tier: PlanTier) => {
    if (!userId) {
      router.push("/login");
      return;
    }
    setUpdating(tier);
    setNotice(null);

    if (tier === "free") {
      await supabase
        .from("profiles")
        .update({ plan_tier: "free", requested_plan: null })
        .eq("id", userId);
      setCurrentPlan("free");
      setRequestedPlan(null);
      setUpdating(null);
      router.push("/studio");
      return;
    }

    await supabase
      .from("profiles")
      .update({ requested_plan: tier })
      .eq("id", userId);

    setRequestedPlan(tier);
    setUpdating(null);
    setNotice(
      "בקשת השדרוג נרשמה! מנהל המערכת יאשר ויפתח עבורך את המסלול בקרוב.",
    );
  };

  const plans = [
    {
      id: "free" as PlanTier,
      name: "חינם (Starter)",
      price: "0 ₪",
      period: "לכל החיים",
      desc: "להתחיל לבנות נוכחות מוזיקלית חכמה ולמדוד קהל",
      badge: null,
      features: [
        "עמוד אמן מעוצב + קישורים לכל הפלטפורמות",
        "עד 2 שירים גמורים להאזנה + כניסה לרדיו המוזיקאים",
        "תצוגת מילים ואקורדים + דירוג מובילי קהילה (VIP)",
        "2 ניתוחי AI בחודש + תגובה בחינם בלוח הנגנים",
        "עד 3 קישורי מעקב פעילים ואיסוף מעריצים",
      ],
    },
    {
      id: "creator" as PlanTier,
      name: "ביניים (Creator)",
      price: "49 ₪",
      period: "לחודש",
      desc: "ליוצרים פעילים שמוציאים סינגלים ורוצים לצמוח",
      badge: "הכי פופולרי",
      features: [
        "הכל בחבילת חינם + תמונת רקע משתקפת",
        "מצב במה ואקורדים חכם 🎸 (שינוי טון + גלילה אוטומטית)",
        "חדר סקיצות ומשוב חי 🎧 (העלאת דמואים והערות לפי שניות)",
        "עד 10 שירים גמורים בעמוד + שידור ברדיו המוזיקאים",
        "עד 15 ניתוחי AI בחודש + שמירת היסטוריית ניתוחים",
        "עד 15 קמפיינים (A/B Test) + מחולל קודי QR להופעות",
      ],
    },
    {
      id: "pro" as PlanTier,
      name: "פרו (Pro / Label)",
      price: "99 ₪",
      period: "לחודש",
      desc: "לאמנים, מפיקים ולייבלים שרוצים מקסימום כוח וחשיפה",
      badge: "ללא הגבלה",
      features: [
        "הכל בחבילת Creator ללא הגבלת שירים וקמפיינים",
        "מצב הופעה חיה 🎤 (בקשות שירים מהקהל + טיפ Bit / PayBox)",
        "כספת מעריצים סודית 🔒 (הקלטות בלעדיות הנפתחות עם קוד)",
        "מסיבת השקה וספירה לאחור ⏳ (חשיפה אוטומטית לסינגל חדש)",
        "פרסום מודעות בלוח הנגנים (כולל החלפות חירום והקלטות)",
        "ניתוחי AI ללא הגבלה + ייצוא רשימת מעריצים ל-Excel",
      ],
    },
  ];

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-gradient-to-b from-zinc-950 via-zinc-900 to-black text-white px-4 py-12 pb-24"
    >
      <div className="max-w-5xl mx-auto space-y-10">
        <div className="flex items-center justify-between">
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition"
          >
            <ArrowRight className="w-4 h-4" />
            <span>חזרה לסטודיו</span>
          </Link>
          <span className="text-xs font-bold text-emerald-400">
            PULSE MUSIC PLANS
          </span>
        </div>

        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-black tracking-tight">
            בחרו את המסלול שיקפיץ את המוזיקה שלכם
          </h1>
          <p className="text-sm text-zinc-400">
            התחילו בחינם ושדרגו בכל רגע בהתאם לקצב ההוצאות והקמפיינים שלכם
          </p>
          {notice && (
            <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-bold text-emerald-300">
              {notice}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isCurrent = currentPlan === plan.id;
            const isPro = plan.id === "pro";
            const isCreator = plan.id === "creator";

            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-6 flex flex-col justify-between gap-6 border transition ${
                  isCreator
                    ? "bg-zinc-900 border-emerald-500 shadow-2xl shadow-emerald-500/10"
                    : isPro
                      ? "bg-gradient-to-b from-purple-950/30 to-zinc-900 border-purple-500/40"
                      : "bg-zinc-900/70 border-zinc-800"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-extrabold text-white">
                      {plan.name}
                    </h2>
                    {plan.badge && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                          isPro
                            ? "bg-purple-500/20 text-purple-300"
                            : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {isPro ? (
                          <Crown className="w-3 h-3" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>{plan.badge}</span>
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-3xl font-black text-white">
                      {plan.price}
                    </span>
                    <span className="text-xs text-zinc-400 mr-1.5">
                      / {plan.period}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {plan.desc}
                  </p>

                  <ul className="space-y-2.5 pt-3 border-t border-zinc-800 text-xs text-zinc-200">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={
                    isCurrent || requestedPlan === plan.id || updating !== null
                  }
                  onClick={() => handleSelectPlan(plan.id)}
                  className={`w-full py-3 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                    isCurrent
                      ? "bg-zinc-800 text-zinc-400 cursor-default"
                      : requestedPlan === plan.id
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-default"
                        : isCreator
                          ? "bg-emerald-500 hover:bg-emerald-400 text-zinc-950"
                          : isPro
                            ? "bg-gradient-to-l from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white"
                            : "bg-zinc-800 hover:bg-zinc-700 text-white"
                  }`}
                >
                  {updating === plan.id && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>
                    {isCurrent
                      ? "המסלול הפעיל שלך"
                      : requestedPlan === plan.id
                        ? "ממתין לאישור מנהל ⏳"
                        : plan.id === "free"
                          ? "התחל בחינם"
                          : "בקש שדרוג למסלול זה"}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
