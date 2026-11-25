import { NextResponse, type NextRequest } from "next/server";
import { djangoLoginUrl, djangoSessionCookieName, sessionCookieHeader } from "@/lib/django";

export function proxy(request: NextRequest) {
  if (!sessionCookieHeader(request.cookies.get(djangoSessionCookieName)?.value)) {
    return NextResponse.redirect(
      djangoLoginUrl(request.nextUrl.pathname + request.nextUrl.search),
      303,
    );
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static/|_next/image|favicon\\.ico|sports/).*)"],
};
