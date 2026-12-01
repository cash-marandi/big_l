import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { store } from "@/lib/db";
import { apiError, readJson } from "@/lib/server";
import { str, toBool } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json(store.all("portfolioItems"));
  } catch (e) { return apiError(e); }
}
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = await readJson(req);
    const item = store.insert("portfolioItems", {
      title: str(body.title) || "Untitled Project",
      category: str(body.category) || "Residential",
      location: str(body.location) ?? null,
      description: str(body.description) ?? "",
      year: str(body.year) ?? null,
      client: str(body.client) ?? null,
      image: str(body.image) ?? null,
      featured: toBool(body.featured),
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json(item, { status: 201 });
  } catch (e) { return apiError(e); }
}