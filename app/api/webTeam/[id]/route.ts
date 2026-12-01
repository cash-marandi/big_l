import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { store } from "@/lib/db";
import { apiError, readJson } from "@/lib/server";
import { str, toBool, toNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    const data = store.get("webTeam", id);
    return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (e) { return apiError(e); }
}
export async function PUT(req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    const body = await readJson(req);
    const data = store.update("webTeam", id, {
      name: str(body.name), title: str(body.title), bio: str(body.bio), photo: str(body.photo),
      order: body.order !== undefined ? toNumber(body.order) : undefined,
      active: body.active !== undefined ? toBool(body.active) : undefined,
    });
    return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (e) { return apiError(e); }
}
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    store.remove("webTeam", id);
    return NextResponse.json({ ok: true });
  } catch (e) { return apiError(e); }
}