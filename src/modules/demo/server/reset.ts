import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { withTransaction } from "@/lib/db";
import { isDemoEnabled } from "@/lib/env/server";

const hash = (value: string) => createHash("sha256").update(value).digest();

/** Раз в сутки: иначе шахматка опустеет, а посетители всё перепутают. */
export async function resetDemo(
  authorization: string | null,
): Promise<"done" | "off" | "forbidden"> {
  if (!isDemoEnabled()) return "off";
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    !timingSafeEqual(hash(authorization ?? ""), hash(`Bearer ${secret}`))
  ) {
    return "forbidden";
  }
  const seeds = await Promise.all(
    ["demo-clear", "demo", "demo-bookings"].map((name) =>
      readFile(join(process.cwd(), "db", "seeds", `${name}.sql`), "utf8"),
    ),
  );
  await withTransaction(async (client) => {
    for (const seed of seeds) await client.query(seed);
  });
  return "done";
}
