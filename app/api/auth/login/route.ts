import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { store, type User } from "@/lib/db";
import { createSession, verifyPassword, logActivity } from "@/lib/auth";
import { apiError, readJson } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await readJson(req);
    const email = String(body.email || "").toLowerCase().trim();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const user = store.findOne<User>("users", (u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }
    if (!user.active) {
      return NextResponse.json(
        { error: "This account is inactive. Contact an administrator." },
        { status: 403 }
      );
    }

    await createSession(user.id, {
      secure:
        req.headers.get("x-forwarded-proto") === "https" ||
        req.nextUrl.protocol === "https:",
    });
    await logActivity(user.id, "auth.login", "User", user.id);

    const { passwordHash: _ph, ...safe } = user;
    return NextResponse.json({ user: safe });
  } catch (e) {
    return apiError(e);
  }
}