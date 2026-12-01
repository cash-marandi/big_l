import { NextResponse } from "next/server";
import { connectDB, isConnected, store } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public health check — visit https://your-app.vercel.app/api/health to see
// whether the server can reach MongoDB and read the store.
export async function GET() {
  try {
    await connectDB();
    return NextResponse.json({
      ok: true,
      connected: isConnected(),
      hasMongoUrl: Boolean(process.env.MONGODB_URL),
      users: store.count("users"),
      time: new Date().toISOString(),
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        connected: false,
        hasMongoUrl: Boolean(process.env.MONGODB_URL),
        error: e instanceof Error ? e.message : String(e),
      },
      { status: 500 }
    );
  }
}