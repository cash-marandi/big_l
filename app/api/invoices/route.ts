import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { listInvoices, createInvoice } from "@/lib/quoteStore";
import { apiError, readJson } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (!can(user, "invoices")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json(listInvoices());
  } catch (e) { return apiError(e); }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (!can(user, "invoices")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = await readJson(req);
    return NextResponse.json(createInvoice(body, user), { status: 201 });
  } catch (e) { return apiError(e); }
}