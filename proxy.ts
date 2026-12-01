import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Optimistic auth check (cookie presence only). Real authorization is enforced
// in the data layer (see lib/auth.ts requireUser) and route handlers.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("sg_session")?.value;

  const isProtected =
    pathname.startsWith("/dashboard") || pathname.startsWith("/portal");

  if (isProtected && !token) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Already logged in and visiting the login page -> go to dashboard.
  if (pathname === "/login" && token) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/portal/:path*", "/login"],
};