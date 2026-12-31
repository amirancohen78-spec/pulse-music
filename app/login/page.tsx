"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Lock,
  Mail,
  Phone,
  Fingerprint,
  Loader2,
  ArrowRight,
  UserPlus,
  LogIn,
  User,
  Eye,
  EyeOff,
  KeyRound,
} from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [authTab, setAuthTab] = useState<"login" | "signup" | "reset">("login");
  const [mode, setMode] = useState<"password" | "sms">("password");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      if (error.message.toLowerCase().includes("email not confirmed")) {
        setErrorMsg(
          "כתובת המייל טרם אומתה. בדוק את תיבת הדואר (כולל ספאם) או כבה אימות מייל בהגדרות Supabase.",
        );
      } else {
        setErrorMsg("פרטי ההתחברות שגויים: " + error.message);
      }
      setLoading(false);
      return;
    }

    router.push("/dashboard");
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    const cleanName = fullName.trim();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: cleanName,
        },
      },
    });

    if (error) {
      if (
        error.status === 429 ||
        error.message.toLowerCase().includes("rate limit")
      ) {
        setErrorMsg(
          "בוצעו יותר מדי ניסיונות הרשמה בדקות האחרונות. המתן מספר דקות ונסה שוב.",
        );
      } else {
        setErrorMsg("שגיאה ביצירת החשבון: " + error.message);
      }
      setLoading(false);
      return;
    }

    if (data.session) {
      await supabase.from("profiles").upsert({
        id: data.user?.id,
        full_name: cleanName || email.split("@")[0],
        plan_tier: "free",
      });
      router.push("/dashboard");
      return;
    }

    setSuccessMsg(
      "החשבון נוצר בהצלחה! כעת ניתן להתחבר (או לאשר את המייל שנשלח אליך).",
    );
    setAuthTab("login");
    setLoading(false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://pulse-il.vercel.app";

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${origin}/settings`,
    });

    setLoading(false);

    if (error) {
      if (
        error.status === 429 ||
        error.message.toLowerCase().includes("rate limit")
      ) {
        setErrorMsg("נשלחו יותר מדי בקשות איפוס. המתן מספר דקות ונסה שוב.");
      } else {
        setErrorMsg("שגיאה בשליחת קישור איפוס: " + error.message);
      }
      return;
    }

    setSuccessMsg(
      "קישור לאיפוס סיסמה נשלח לכתובת המייל שלך! בדוק את תיבת הדואר (כולל ספאם).",
    );
  };

  const handleBiometricLogin = async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const authAny = supabase.auth as any;
      if (typeof authAny.signInWithPasskey === "function") {
        const { error } = await authAny.signInWithPasskey();
        if (error) throw error;
        router.push("/dashboard");
        return;
      }

      const { data: factors } = await supabase.auth.mfa.listFactors();
      const webauthnFactor = factors?.webauthn?.[0];
      if (webauthnFactor) {
        const { error } = await authAny.mfa.challengeAndVerify({
          factorId: webauthnFactor.id,
        });
        if (error) throw error;
        router.push("/dashboard");
        return;
      }

      setErrorMsg(
        "יש להתחבר תחילה עם סיסמה ולהגדיר טביעת אצבע בהגדרות הדשבורד.",
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "האימות הביומטרי נכשל");
    } finally {
      setLoading(false);
    }
  };

  const handleSendSms = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    const cleanPhone = phone.trim().replace(/[^0-9+]/g, "");
    const formattedPhone = cleanPhone.startsWith("0")
      ? `+972${cleanPhone.slice(1)}`
      : cleanPhone;

    const { error } = await supabase.auth.signInWithOtp({
      phone: formattedPhone,
    });
    if (error) {
      setErrorMsg("שגיאה בשליחת SMS: " + error.message);
      setLoading(false);
      return;
    }

    setOtpSent(true);
    setLoading(false);
  };

  const handleVerifySms = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    const cleanPhone = phone.trim().replace(/[^0-9+]/g, "");
    const formattedPhone = cleanPhone.startsWith("0")
      ? `+972${cleanPhone.slice(1)}`
      : cleanPhone;

    const { error } = await supabase.auth.verifyOtp({
      phone: formattedPhone,
      token: otpCode.trim(),
      type: "sms",
    });

    if (error) {
      setErrorMsg("קוד האימות שגוי או פג תוקף");
      setLoading(false);
      return;
    }

    router.push("/dashboard");
  };
  return (
    <main
      className="relative min-h-screen overflow-hidden bg-zinc-950 text-white flex flex-col items-center justify-center px-4 py-10"
      dir="rtl"
    >
      <div className="pointer-events-none absolute -top-32 right-1/4 h-72 w-72 rounded-full bg-purple-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />

      <div className="relative w-full max-w-md rounded-3xl bg-zinc-900/85 backdrop-blur-xl border border-zinc-800 p-6 md:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-lg">
            <Lock className="w-5 h-5" />
            <span>Pulse Music ID</span>
          </div>
          <Link
            href="/"
            className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1"
          >
            <span>חזרה לדף הבית</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-full bg-zinc-950 p-1.5 border border-zinc-800">
          <button
            type="button"
            onClick={() => {
              setAuthTab("login");
              setErrorMsg("");
              setSuccessMsg("");
            }}
            className={`py-2.5 rounded-full text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
              authTab === "login" || authTab === "reset"
                ? "bg-gradient-to-l from-purple-600 to-emerald-500 text-white shadow-md"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>התחברות</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthTab("signup");
              setMode("password");
              setErrorMsg("");
              setSuccessMsg("");
            }}
            className={`py-2.5 rounded-full text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
              authTab === "signup"
                ? "bg-gradient-to-l from-purple-600 to-emerald-500 text-white shadow-md"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>הרשמה חדשה</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs leading-relaxed">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs leading-relaxed">
            {successMsg}
          </div>
        )}

        {authTab === "reset" ? (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-purple-300">
              <KeyRound className="w-4 h-4" />
              <span>איפוס סיסמה דרך המייל</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              הזן את כתובת האימייל שאיתה נרשמת ונשלח אליך קישור לבחירת סיסמה
              חדשה.
            </p>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">אימייל</label>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="artist@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-purple-600 hover:bg-purple-500 text-white font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>שלח קישור לאיפוס סיסמה</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className="w-full text-center text-xs text-zinc-400 hover:text-white pt-1 cursor-pointer"
            >
              חזרה למסך התחברות
            </button>
          </form>
        ) : authTab === "signup" ? (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                שם מלא / שם אמן
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute right-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="לדוגמה: עמירן כהן"
                  className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">אימייל</label>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="artist@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                בחר סיסמה (לפחות 6 תווים)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute left-3 top-2.5 text-zinc-400 hover:text-white cursor-pointer"
                  aria-label={showPassword ? "הסתר סיסמה" : "הצג סיסמה"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>צור חשבון אמן בחינם</span>
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              onClick={handleBiometricLogin}
              disabled={loading}
              className="w-full py-3 px-4 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-emerald-500/40 text-emerald-400 font-bold text-sm flex items-center justify-center gap-2.5 transition cursor-pointer disabled:opacity-50"
            >
              <Fingerprint className="w-5 h-5" />
              <span>כניסה מהירה עם טביעת אצבע / Face ID</span>
            </button>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-zinc-800" />
              <span className="flex-shrink mx-3 text-xs text-zinc-500">
                או באמצעות
              </span>
              <div className="flex-grow border-t border-zinc-800" />
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-zinc-950 border border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setMode("password");
                  setErrorMsg("");
                }}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  mode === "password"
                    ? "bg-emerald-500 text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>מייל וסיסמה</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("sms");
                  setErrorMsg("");
                }}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  mode === "sms"
                    ? "bg-emerald-500 text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>קוד אימות SMS</span>
              </button>
            </div>

            {mode === "password" ? (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    אימייל
                  </label>
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="amirancohen78@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs text-zinc-400">סיסמה</label>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab("reset");
                        setErrorMsg("");
                        setSuccessMsg("");
                      }}
                      className="text-[11px] font-bold text-purple-400 hover:text-purple-300 cursor-pointer"
                    >
                      שכחתי סיסמה?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute left-3 top-2.5 text-zinc-400 hover:text-white cursor-pointer"
                      aria-label={showPassword ? "הסתר סיסמה" : "הצג סיסמה"}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>התחבר לדשבורד</span>
                </button>
              </form>
            ) : !otpSent ? (
              <form onSubmit={handleSendSms} className="space-y-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    מספר טלפון נייד
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="050-0000000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white text-left"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>שלח קוד ב-SMS</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifySms} className="space-y-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    הזן את הקוד בן 6 הספרות שנשלח אליך
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-center text-lg tracking-widest text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>אמת והיכנס</span>
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
}
