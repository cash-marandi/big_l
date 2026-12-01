import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { resources } from "@/lib/resources";
import { apiError, readJson } from "@/lib/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ resource: string }> };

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
    const { resource } = await ctx.params;
    const handlers = resources[resource];
    if (!handlers?.list) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
    const user = await requireUser();
    const mod = RESOURCE_MODULE[resource];
    if (mod && !can(user, mod)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const params = new URL(req.url).searchParams;
    const data = await handlers.list({ user, params, body: {} });
    return NextResponse.json(data);
  } catch (e) {
    return apiError(e);
  }
}

export async function POST(req: NextRequest, ctx: Ctx) {
  try {
    const { resource } = await ctx.params;
    const handlers = resources[resource];
    if (!handlers?.create) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
    const user = await requireUser();
    const mod = RESOURCE_MODULE[resource];
    if (mod && !can(user, mod)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = await readJson(req);
    const params = new URL(req.url).searchParams;
    const data = await handlers.create({ user, params, body });
    return NextResponse.json(data, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}