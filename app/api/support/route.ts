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

    // אם זו בקשת מנוי / ביטול / פנייה לאדמין — שומרים מיד בטבלת הפניות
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

    // מענה AI חכם לשאלות תפעול ושימוש במערכת
    const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
    const systemPrompt = `אתה מרכז התמיכה החכם והמדריך האישי של פלטפורמת Pulse Music למוזיקאים ואמנים.
תפקידך להדריך משתמשים שלב-אחר-שלב בצורה חמה, סבלנית, ברורה ומעשית (בעברית).

הנה המדריך המלא לפיצ'רים במערכת כדי שתוכל להסביר כל פעולה:
1. עיצוב עמוד אמן, תמונות וקישורי סטרימינג:
   - נכנסים לדשבורד -> תפריט צד "עמוד אמן, הופעות ומדיות" -> תת-לשונית "כללי, עיצוב ומדיות".
   - ניתן להדביק קישור Spotify וללחוץ "שאב פרטים עכשיו" למילוי אוטומטי, לבחור צבע ערכת נושא, ולהעלות תמונת פרופיל ותמונת רקע.
2. העלאת שירים לגלריה, מילים, אקורדים וקרדיטים:
   - בדשבורד -> "עמוד אמן, הופעות ומדיות" -> גוללים ל"ניהול גלריית שירים גמורים".
   - מעלים קובץ MP3/WAV (ה-AI מזהה אוטומטית כלי נגינה ואקורדים!).
   - לאחר ההעלאה לוחצים על "ערוך עמוד שיר" כדי להוסיף עטיפה, כותב, מלחין, מעבד, מילות שיר, אקורדים וסיפור/ביקורת עיתונות.
3. הופעות ותיק עיתונות (EPK):
   - בדשבורד -> "עמוד אמן, הופעות ומדיות" -> תת-לשונית "לוח הופעות" (להוספת תאריכים ומחירי/קישורי כרטיסים) או תת-לשונית "תיק עיתונות (EPK)" (לקומוניקט לרדיו ופרטי בוקינג).
4. קישורי מעקב וקודי QR להופעות:
   - בדשבורד -> "קישורים וקמפיינים" -> בוחרים מקור הגעה (טיקטוק, אינסטגרם, וואטסאפ), נותנים שם ל-Hook, ולוחצים "צור קישור מעקב". משם אפשר גם להוריד קוד QR להדפסה.
5. אולפן AI ודוקטור שירים:
   - בדשבורד -> "אולפן AI ושיפור שירים" -> אפשר לנתח שיר, לקבל משוב מהדוקטור AI, וליצור קמפיין הצבעות לקהל.
6. העברה לארכיון ושחזור:
   - בעמוד האמן הציבורי (כשמחוברים) מופיעים מתחת לכל שיר כפתורי "העבר לארכיון" ו-"מחק".
   - בדשבורד תחת "ארכיון שירים וקמפיינים" אפשר לערוך, לשחזר לעמוד האמן, או למחוק לצמיתות.
7. התקנה כאפליקציה בנייד (PWA):
   - פותחים את האתר בדפדפן בנייד -> תפריט דפדפן -> "הוסף למסך הבית" (Add to Home Screen).

כלל ברזל:
- תן תשובות מסודרות עם שלבים ברורים (1, 2, 3) כשמבקשים הדרכה.
- אם המשתמש שואל על שדרוג מנוי, ביטול מנוי, תשלום או בעיה בחשבון, אמור לו שהפנייה הועברה למנהל המערכת לטיפול אישי.`;

    if (process.env.GEMINI_API_KEY) {
      const geminiRes = await fetch(
        `https://googleapis.com{process.env.GEMINI_API_KEY}`,
        {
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
        },
      );

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const aiText =
          data?.candidates?.[0]?.content?.parts?.[0]?.text ||
          "אשמח לעזור! תוכל לפרט מעט יותר במה מדובר?";
        return NextResponse.json({ reply: aiText, escalated: false });
      }
    }

    if (apiKey && process.env.OPENAI_API_KEY) {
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
        const aiText =
          data?.choices?.[0]?.message?.content ||
          "אשמח לעזור! תוכל לפרט מעט יותר במה מדובר?";
        return NextResponse.json({ reply: aiText, escalated: false });
      }
    }

    // מענה גיבוי חכם אם מפתח ה-AI לא הוגדר בשרת
    return NextResponse.json({
      reply:
        "שלום! אני עוזר התמיכה של Pulse Music. תוכל לנהל שירים, מילים, אקורדים והופעות דרך 'עמוד אמן, הופעות ומדיות' בדשבורד. אם תרצה שאעביר פנייה אישית למנהל המערכת, לחץ על הכפתור למטה.",
      escalated: false,
    });
  } catch {
    return NextResponse.json(
      { error: "שגיאה בעיבוד פניית התמיכה" },
      { status: 500 },
    );
  }
}
