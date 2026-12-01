import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { store } from "@/lib/db";
import { apiError, readJson } from "@/lib/server";
import { str, toBool } from "@/lib/utils";

export const dynamic = "force-dynamic";

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export async function GET() {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json(store.all("blogPosts"));
  } catch (e) { return apiError(e); }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (!can(user, "settings")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = await readJson(req);
    const title = str(body.title) || "Untitled";
    const post = store.insert("blogPosts", {
      title,
      slug: str(body.slug) || slugify(title),
      excerpt: str(body.excerpt) ?? null,
      body: str(body.body) ?? "",
      category: str(body.category) || "Company News",
      coverImage: str(body.coverImage) ?? null,
      published: toBool(body.published),
      author: str(body.author) || "Select Group Team",
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json(post, { status: 201 });
  } catch (e) { return apiError(e); }
}