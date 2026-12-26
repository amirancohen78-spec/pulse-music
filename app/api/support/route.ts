import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

const BILLING_KEYWORDS = [
  "מנוי",
  "ביטול",
  "לבטל",
  "שדרוג",
  "לשדרג",
  "תשלום",
  "חיוב",
  "החזר",
  "חשבונית",
  "מסלול",
  "pro",
  "creator",
  "cancel",
  "refund",
  "billing",
  "נציג",
  "אדמין",
  "מנהל",
];

function getSmartFallbackGuide(question: string): string {
  const q = question.toLowerCase();

  if (
    q.includes("qr") ||
    q.includes("קישור") ||
    q.includes("קמפיין") ||
    q.includes("מעקב")
  ) {
    return `כך יוצרים קישור מעקב חכם וקוד QR להופעות:\n1. היכנסו לדשבורד -> בתפריט הצד בחרו ב-"קישורים וקמפיינים".\n2. בחרו את מקור ההגעה (טיקטוק, אינסטגרם, וואטסאפ וכו'), הזינו שם ל-Hook ולחצו "צור קישור מעקב".\n3. מתחת לטבלת הקישורים תוכלו להוריד קוד QR ממותג להדפסה או שיתוף בסטורי!`;
  }

  if (
    q.includes("אקורד") ||
    q.includes("מילים") ||
    q.includes("שיר") ||
    q.includes("העלא") ||
    q.includes("גלרי")
  ) {
    return `כך מעלים שיר ומוסיפים מילים, אקורדים וקרדיטים:\n1. היכנסו לדשבורד -> "עמוד אמן, הופעות ומדיות".\n2. גללו למטה ל-"ניהול גלריית שירים גמורים", בחרו קובץ MP3/WAV ולחצו "העלה לגלריה" (ה-AI יזהה כלים ואקורדים אוטומטית!).\n3. לחצו על כפתור "ערוך עמוד שיר" ליד השיר כדי להוסיף עטיפה, כותב, מלחין, מעבד, מילים מלאות ואקורדים.`;
  }

  if (
    q.includes("ארכיון") ||
    q.includes("מחיק") ||
    q.includes("שחזור") ||
    q.includes("להסתיר")
  ) {
    return `כך מעבירים שיר לארכיון או משחזרים אותו:\n1. בעמוד האמן הציבורי (כשאתם מחוברים), לחצו על "העבר לארכיון" מתחת לשיר — הוא יוסתר מיד מהקהל.\n2. בדשבורד, היכנסו ללשונית "ארכיון שירים וקמפיינים" בתפריט הצד כדי לערוך, לשחזר לעמוד האמן או למחוק לצמיתות.`;
  }

  if (
    q.includes("הופע") ||
    q.includes("כרטיס") ||
    q.includes("epk") ||
    q.includes("עיתונ") ||
    q.includes("רדיו")
  ) {
    return `כך מעדכנים הופעות ותיק עיתונות (EPK):\n1. בדשבורד -> "עמוד אמן, הופעות ומדיות".\n2. בחרו בתת-הלשונית "לוח הופעות" להוספת תאריכים וקישורים לכרטיסים, או בתת-הלשונית "תיק עיתונות (EPK)" לעדכון קומוניקט ופרטי בוקינג.`;
  }

  if (
    q.includes("אפליקצ") ||
    q.includes("נייד") ||
    q.includes("טלפון") ||
    q.includes("מסך הבית") ||
    q.includes("pwa")
  ) {
    return `כך מתקינים את Pulse Music כאפליקציה בנייד:\n1. פתחו את האתר בדפדפן בטלפון (Chrome באנדרואיד או Safari באייפון).\n2. לחצו על תפריט הדפדפן (שלוש נקודות או כפתור השיתוף) ובחרו ב-"הוסף למסך הבית" (Add to Home Screen).`;
  }

  return `אשמח לעזור! הנה קיצור הדרך לכל הפעולות בדשבורד:\n• עיצוב עמוד אמן, הופעות ו-EPK: תחת "עמוד אמן, הופעות ומדיות".\n• העלאת שירים, מילים ואקורדים: גללו ל-"ניהול גלריית שירים גמורים" ולחצו "ערוך עמוד שיר".\n• קישורי מעקב וקודי QR: תחת "קישורים וקמפיינים".\n• אם תרצו עזרה בנושא מנוי או ביטול, כתבו לי כאן ואעביר מיד למנהל המערכת!`;
}

export async function POST(req: Request) {
  try {
    const { message, userId, userEmail, artistName, forceEscalate } =
      await req.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "חסרה הודעה" }, { status: 400 });
    }

    const lower = message.toLowerCase();
    const isBillingOrEscalation =
      Boolean(forceEscalate) ||
      BILLING_KEYWORDS.some((kw) => lower.includes(kw));

    if (isBillingOrEscalation) {
      await supabaseAdmin.from("support_tickets").insert({
        user_id: userId || null,
        user_email: userEmail || "אורח / לא צוין",
        artist_name: artistName || "אמן במערכת",
        category:
          lower.includes("ביטול") || lower.includes("לבטל")
            ? "cancellation"
            : "subscription_or_admin",
        message: message.trim(),
        ai_summary: "הופנה אוטומטית על ידי עוזר התמיכה בנושא מנוי/ביטול",
        status: "open",
      });

      return NextResponse.json({
        reply:
          "זיהיתי שפנייתך קשורה לניהול מנוי, שדרוג או ביטול. פתחתי עבורך פנייה רשמית והעברתי אותה ישירות למנהל המערכת (Admin) לטיפול אישי ומהיר! 📩",
        escalated: true,
      });
    }

    const systemPrompt = `אתה מרכז התמיכה החכם והמדריך האישי של פלטפורמת Pulse Music למוזיקאים ואמנים. ענה בעברית ברורה, חמה ומסודרת שלב-אחר-שלב.`;

    if (process.env.GEMINI_API_KEY) {
      try {
        const geminiUrl = "https://googleapis.com" + process.env.GEMINI_API_KEY;
        const geminiRes = await fetch(geminiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [{ text: `${systemPrompt}\n\nשאלת המשתמש: ${message}` }],
              },
            ],
          }),
        });

        if (geminiRes.ok) {
          const data = await geminiRes.json();
          const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (aiText) {
            return NextResponse.json({ reply: aiText, escalated: false });
          }
        }
      } catch {
        // ממשיכים לגיבוי החכם
      }
    }

    if (process.env.OPENAI_API_KEY) {
      try {
        const openAiRes = await fetch("https://openai.com", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: message },
            ],
          }),
        });

        if (openAiRes.ok) {
          const data = await openAiRes.json();
          const aiText = data?.choices?.[0]?.message?.content;
          if (aiText) {
            return NextResponse.json({ reply: aiText, escalated: false });
          }
        }
      } catch {
        // ממשיכים לגיבוי החכם
      }
    }

    return NextResponse.json({
      reply: getSmartFallbackGuide(message),
      escalated: false,
    });
  } catch {
    return NextResponse.json({
      reply: getSmartFallbackGuide(""),
      escalated: false,
    });
  }
}
