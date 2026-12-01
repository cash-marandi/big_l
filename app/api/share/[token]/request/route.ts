import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { store, connectDB, type ShareLink } from "@/lib/db";
import { notifyAdmins, notifyProjectManager } from "@/lib/notify";
import { readJson } from "@/lib/server";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ token: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  try {
    await connectDB();
    const { token } = await ctx.params;
    const sl = store.findOne<ShareLink>("shareLinks", (s) => s.token === token && s.active);
    if (!sl) return NextResponse.json({ error: "Link not found" }, { status: 404 });

    const body = await readJson(req);
    const message = String(body.message || "").trim();
    if (!message) return NextResponse.json({ error: "Message is required" }, { status: 400 });

    const created = store.insert("shareRequests", {
      shareId: sl.id,
      projectId: sl.projectId,
      jobCardId: sl.jobCardId ?? null,
      name: String(body.name || "Guest").slice(0, 80),
      role: body.role ? String(body.role).slice(0, 40) : null,
      type: String(body.type || "REQUEST").slice(0, 40),
      message: message.slice(0, 2000),
      status: "OPEN",
    });

    const p = store.get("projects", sl.projectId);
    notifyProjectManager(p?.managerId, "New share request", `${created.name}: ${created.type}`, "INFO", `/dashboard/projects/${sl.projectId}`);
    notifyAdmins("New share request", `${created.name} (${sl.audience}) on ${p?.name || "project"}`, "INFO", `/dashboard/projects/${sl.projectId}`);

    return NextResponse.json({ ok: true, id: created.id });
  } catch (e) {
    console.error("[share-request]", e);
    return NextResponse.json({ error: "Failed to submit" }, { status: 500 });
  }
}