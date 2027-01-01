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
  "plus",
  "creator",
  "cancel",
  "refund",
  "billing",
  "נציג",
  "אדמין",
  "מנהל",
];

function getGuestFallbackGuide(question: string): string {
  const q = question.toLowerCase();

  if (q.includes("סיסמ") || q.includes("איפוס") || q.includes("שכחתי")) {
    return `כך מאפסים סיסמה שנשכחה ב-Pulse Music:\n1. היכנסו לעמוד הכניסה (/login) ולחצו על הקישור "שכחתי סיסמה?" מתחת לשדה הסיסמה.\n2. הזינו את כתובת האימייל שאיתה נרשמתם ולחצו "שלח קישור לאיפוס סיסמה".\n3. פתחו את המייל שנשלח אליכם (מאת Pulse Music) ולחצו על הכפתור "הגדר סיסמה חדשה" לבחירת סיסמה מעודכנת.`;
  }

  if (q.includes("הרשמ") || q.includes("חשבון") || q.includes("להצטרף")) {
    return `כך פותחים חשבון אמן חדש בחינם:\n1. לחצו בראש העמוד על הכפתור "התחברות / הרשמה" (או עברו לנתיב /login).\n2. בחרו בלשונית "הרשמה חדשה", הזינו שם אמן, כתובת אימייל וסיסמה (לפחות 6 תווים).\n3. לחצו "צור חשבון אמן בחינם" ותועברו מיד לדשבורד האישי שלכם!`;
  }

  return `אני עוזר ההרשמה והכניסה הטכני של Pulse Music.\nאשמח לעזור לך בכל שאלה לגבי:\n• פתיחת חשבון אמן חדש בעמוד /login\n• התחברות באמצעות אימייל וסיסמה, קוד SMS או זיהוי ביומטרי\n• איפוס סיסמה שנשכחה\n\nלגישה לכלי ההפקה, הרדיו ולוח הנגנים יש להתחבר תחילה לחשבון.`;
}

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
    return `כך מעלים שיר ומוסיפים מילים, אקורדים וקרדיטים:\n1. היכנסו לדשבורד -> "עמוד אמן, הופעות ומדיות".\n2. גללו למטה ל-"ניהול גלריית שירים גמורים", בחרו קובץ MP3/WAV ולחצו "העלה לגלריה".\n3. לחצו על כפתור "ערוך עמוד שיר" ליד השיר כדי להוסיף עטיפה, קרדיטים, מילים מלאות ואקורדים.`;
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

  return `אשמח לעזור! הנה קיצור הדרך לכל הפעולות בדשבורד:\n• עיצוב עמוד אמן, הופעות ו-EPK: תחת "עמוד אמן, הופעות ומדיות".\n• אולפן AI, מלחין סקיצות ו-Makeover: תחת "אולפן AI ושיפור שירים".\n• קישורי מעקב וקודי QR: תחת "קישורים וקמפיינים".\n• אם תרצו עזרה בנושא מנוי או שדרוג, כתבו לי כאן ואעביר מיד למנהל המערכת!`;
}
export async function POST(req: Request) {
  try {
    const { message, userId, userEmail, artistName, forceEscalate, guestMode } =
      await req.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "חסרה הודעה" }, { status: 400 });
    }

    const isGuest = !userId || Boolean(guestMode);
    const lower = message.toLowerCase();

    if (!isGuest) {
      const isBillingOrEscalation =
        Boolean(forceEscalate) ||
        BILLING_KEYWORDS.some((kw) => lower.includes(kw));

      if (isBillingOrEscalation) {
        await supabaseAdmin.from("support_tickets").insert({
          user_id: userId,
          user_email: userEmail || "לא צוין",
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
            "זיהיתי שפנייתך קשורה לניהול מנוי, שדרוג או ביטול. פתחתי עבורך פנייה רשמית והעברתי אותה ישירות למנהל המערכת (Admin) לטיפול אישי ומהיר!",
          escalated: true,
        });
      }
    }

    const systemPrompt = isGuest
      ? `אתה עוזר תמיכה טכנית להרשמה והתחברות בלבד באתר Pulse Music.
ענה בעברית קצרה וברורה אך ורק על נושאי הרשמה, פתיחת חשבון, התחברות (מייל, SMS, טביעת אצבע) ואיפוס סיסמה דרך עמוד /login.
אסור לך בשום אופן לכתוב שירים, להלחין, לנתח מוזיקה, לחפש אמנים/נגנים או לענות על שאלות שאינן קשורות לכניסה והרשמה לאתר. אם המשתמש שואל על נושא אחר, הזמן אותו בנימוס להתחבר או להירשם בעמוד /login.`
      : `אתה מרכז התמיכה החכם והמדריך האישי של פלטפורמת Pulse Music למוזיקאים ואמנים. ענה בעברית ברורה, חמה ומסודרת שלב-אחר-שלב.`;

    if (process.env.GEMINI_API_KEY) {
      try {
        const geminiUrl = `https://googleapis.com{process.env.GEMINI_API_KEY}`;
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

    return NextResponse.json({
      reply: isGuest
        ? getGuestFallbackGuide(message)
        : getSmartFallbackGuide(message),
      escalated: false,
    });
  } catch {
    return NextResponse.json({
      reply: getGuestFallbackGuide(""),
      escalated: false,
    });
  }
}
