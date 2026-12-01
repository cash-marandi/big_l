import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Runs before every matched request (Node.js runtime on Vercel). Ensures the
// MongoDB connection + cache are ready before any page/route reads the store.
export async function proxy(request: NextRequest) {
  try {
    const { connectDB } = await import("./lib/db");
    await connectDB();
  } catch (e) {
    console.error("[proxy] DB connect failed:", e instanceof Error ? e.message : e);
  }

  const { pathname } = request.nextUrl;
  const token = request.cookies.get("sg_session")?.value;

  const isProtected =
    pathname.startsWith("/dashboard") || pathname.startsWith("/portal");

  if (isProtected && !token) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (pathname === "/login" && token) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff|woff2|ttf).*).*)"],
};