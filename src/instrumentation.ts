/** Выполняется один раз при запуске сервера. */
export async function register() {
  // На Vercel база рядом, а функция не должна ждать лишнего.
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.VERCEL) return;
  if (process.env.NEXT_PHASE === "phase-production-build" || !process.env.DATABASE_URL) return;
  const { warmPool } = await import("@/lib/db");
  void warmPool();
}
