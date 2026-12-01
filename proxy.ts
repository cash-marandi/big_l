import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { connectDB } from "./lib/db";

// Runs before every matched request (Node.js runtime on Vercel). Ensures the
// MongoDB connection + cache are ready before any page/route reads the store.
export async function proxy(request: NextRequest) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await connectDB();
      break;
    } catch (e) {
      console.error(`[proxy] DB connect attempt ${attempt} failed:`, e instanceof Error ? e.message : e);
      if (attempt < 3) await new Promise((r) => setTimeout(r, 2000));
    }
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