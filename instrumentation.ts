// Runs once when the Next.js server starts (Node runtime). Connects to MongoDB
// with retries, and the store also lazily reconnects on first use (see auth.ts).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { connectDB } = await import("./lib/db");
      for (let attempt = 1; attempt <= 6; attempt++) {
        try {
          await connectDB();
          console.log("[instrumentation] MongoDB connected & store ready");
          return;
        } catch (e) {
          console.error(
            `[instrumentation] MongoDB connect attempt ${attempt} failed:`,
            e instanceof Error ? e.message : e
          );
          await new Promise((r) => setTimeout(r, 5000));
        }
      }
      console.error("[instrumentation] MongoDB unavailable after retries; will retry lazily on first request.");
    } catch (e) {
      console.error("[instrumentation] init error:", e instanceof Error ? e.message : e);
    }
  }
}