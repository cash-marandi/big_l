import type { NextRequest } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { store, type ShareLink } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");
type Ctx = { params: Promise<{ token: string; name: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { token, name } = await ctx.params;
  const sl = store.findOne<ShareLink>("shareLinks", (s) => s.token === token && s.active);
  if (!sl) return new Response("Not found", { status: 404 });

  let sections: string[] = [];
  try { sections = JSON.parse(sl.sections); } catch {}
  if (!sections.includes("documents") && !sections.includes("drawings")) {
    return new Response("Forbidden", { status: 403 });
  }

  const safe = path.basename(name);
  if (!/^[a-zA-Z0-9._-]+$/.test(safe)) return new Response("Bad request", { status: 400 });

  try {
    const data = await readFile(path.join(UPLOAD_DIR, safe));
    const ext = path.extname(safe).toLowerCase();
    const types: Record<string, string> = {
      ".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
      ".webp": "image/webp", ".dwg": "application/acad", ".txt": "text/plain",
    };
    return new Response(data, { headers: { "Content-Type": types[ext] || "application/octet-stream", "Cache-Control": "private, max-age=300" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}