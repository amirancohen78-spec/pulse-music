import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const hostname = request.headers.get("host") || "";

  // התעלמות מכתובת הברירת מחדל של Vercel ומעבודה מקומית
  if (
    hostname.includes("vercel.app") ||
    hostname.includes("localhost") ||
    hostname.startsWith("www.")
  ) {
    return NextResponse.next();
  }

  // חילוץ שם הסאב-דומיין כאשר מחובר דומיין ראשי (לדוגמה: amiran.pulsemusic.co.il)
  const parts = hostname.split(".");
  const isIsraeliDomain =
    hostname.endsWith(".co.il") || hostname.endsWith(".org.il");
  const minPartsForSubdomain = isIsraeliDomain ? 4 : 3;

  if (parts.length >= minPartsForSubdomain) {
    const subdomain = parts[0];
    if (subdomain !== "app" && subdomain !== "api") {
      url.pathname = `/${subdomain}${url.pathname === "/" ? "" : url.pathname}`;
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};
