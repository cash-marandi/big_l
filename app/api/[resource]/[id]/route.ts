import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { resources } from "@/lib/resources";
import { apiError, readJson } from "@/lib/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ resource: string; id: string }> };

const RESOURCE_MODULE: Record<string, string> = {
  leads: "leads",
  projects: "projects",
  jobCards: "projects",
  tasks: "projects",
  quotes: "quotes",
  invoices: "invoices",
  payments: "invoices",
  clients: "clients",
  documents: "documents",
  inspections: "inspections",
  drawings: "drawings",
  transmittals: "drawings",
  changeOrders: "projects",
  rfis: "projects",
  projectActivity: "projects",
  shareLinks: "projects",
  shareRequests: "projects",
  stageTemplates: "projects",
  users: "team",
  settings: "settings",
};

export async function GET(req: NextRequest, ctx: Ctx) {
  try {
    const { resource, id } = await ctx.params;
    const handlers = resources[resource];
    if (!handlers?.get) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
    const user = await requireUser();
    const mod = RESOURCE_MODULE[resource];
    if (mod && !can(user, mod)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const data = await handlers.get(id, { user, params: new URL(req.url).searchParams, body: {} });
    if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(data);
  } catch (e) {
    return apiError(e);
  }
}

async function handleUpdate(req: NextRequest, ctx: Ctx) {
  try {
    const { resource, id } = await ctx.params;
    const handlers = resources[resource];
    if (!handlers?.update) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
    const user = await requireUser();
    const mod = RESOURCE_MODULE[resource];
    if (mod && !can(user, mod)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = await readJson(req);
    const data = await handlers.update(id, { user, params: new URL(req.url).searchParams, body });
    if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(data);
  } catch (e) {
    return apiError(e);
  }
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  return handleUpdate(req, ctx);
}
export async function PATCH(req: NextRequest, ctx: Ctx) {
  return handleUpdate(req, ctx);
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  try {
    const { resource, id } = await ctx.params;
    const handlers = resources[resource];
    if (!handlers?.remove) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
    const user = await requireUser();
    const mod = RESOURCE_MODULE[resource];
    if (mod && !can(user, mod)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const data = await handlers.remove(id, { user, params: new URL(req.url).searchParams, body: {} });
    return NextResponse.json(data ?? { ok: true });
  } catch (e) {
    return apiError(e);
  }
}