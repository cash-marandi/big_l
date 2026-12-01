import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { store } from "@/lib/db";
import { apiError, readJson } from "@/lib/server";
import { str, toBool } from "@/lib/utils";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    const data = store.get("portfolioItems", id);
    return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (e) { return apiError(e); }
}
export async function PUT(req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    const body = await readJson(req);
    const data = store.update("portfolioItems", id, {
      title: str(body.title), category: str(body.category), location: str(body.location),
      description: str(body.description), year: str(body.year), client: str(body.client), image: str(body.image),
      featured: body.featured !== undefined ? toBool(body.featured) : undefined,
    });
    return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (e) { return apiError(e); }
}
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    store.remove("portfolioItems", id);
    return NextResponse.json({ ok: true });
  } catch (e) { return apiError(e); }
}