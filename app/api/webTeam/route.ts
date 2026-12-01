import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { store } from "@/lib/db";
import { apiError, readJson } from "@/lib/server";
import { str, toBool, toNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json(store.all("webTeam"));
  } catch (e) { return apiError(e); }
}
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = await readJson(req);
    const m = store.insert("webTeam", {
      name: str(body.name) || "Team Member",
      title: str(body.title) || "Engineer",
      bio: str(body.bio) ?? null,
      photo: str(body.photo) ?? null,
      order: toNumber(body.order, 0),
      active: body.active !== undefined ? toBool(body.active) : true,
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json(m, { status: 201 });
  } catch (e) { return apiError(e); }
}