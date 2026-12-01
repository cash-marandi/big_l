// Server-only helpers for API route handlers.
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/* -------------------------------- Errors ---------------------------------- */

// Duck-typed check for AuthError (avoids importing server-only auth module into
// a shared file). AuthError carries a numeric `status`.
export function apiError(error: unknown) {
  if (
    error &&
    typeof error === "object" &&
    "status" in error &&
    typeof (error as { status?: unknown }).status === "number"
  ) {
    const e = error as { message: string; status: number };
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
  console.error("[api]", error);
  const message =
    error instanceof Error ? error.message : "Something went wrong";
  return NextResponse.json({ error: message }, { status: 500 });
}

/* ----------------------------- Request helpers ---------------------------- */

export async function readJson(
  req: NextRequest
): Promise<Record<string, unknown>> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function paginate<T>(items: T[], req: NextRequest) {
  const url = new URL(req.url);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const pageSize = Math.min(
    100,
    Math.max(1, Number(url.searchParams.get("pageSize")) || 50)
  );
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page,
    pageSize,
    total: items.length,
  };
}