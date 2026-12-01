import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { destroySession, logActivity, getSessionUser } from "@/lib/auth";
import { apiError } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(_req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (user) await logActivity(user.id, "auth.logout", "User", user.id);
    await destroySession();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}