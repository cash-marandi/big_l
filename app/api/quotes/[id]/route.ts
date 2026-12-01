import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getQuote, updateQuote, removeQuote } from "@/lib/quoteStore";
import { apiError, readJson } from "@/lib/server";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "quotes")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    const data = getQuote(id);
    return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (e) { return apiError(e); }
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "quotes")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    const body = await readJson(req);
    const data = updateQuote(id, body, user);
    return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (e) { return apiError(e); }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "quotes")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    return NextResponse.json(removeQuote(id));
  } catch (e) { return apiError(e); }
}