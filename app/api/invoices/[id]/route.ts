import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getInvoice, updateInvoice, removeInvoice } from "@/lib/quoteStore";
import { apiError, readJson } from "@/lib/server";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "invoices")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    const data = getInvoice(id);
    return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (e) { return apiError(e); }
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "invoices")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    const body = await readJson(req);
    const data = updateInvoice(id, body, user);
    return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (e) { return apiError(e); }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  try {
    const user = await requireUser();
    if (!can(user, "invoices")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await ctx.params;
    return NextResponse.json(removeInvoice(id));
  } catch (e) { return apiError(e); }
}