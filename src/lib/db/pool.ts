import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { Pool, types, type CustomTypesConfig } from "pg";
import { parseServerEnv } from "@/lib/env/server";

// Календарный день остаётся строкой YYYY-MM-DD: объект Date сдвинул бы его.
const getTypeParser: CustomTypesConfig["getTypeParser"] = (oid, format) =>
  oid === types.builtins.DATE
    ? (value: string) => value
    : types.getTypeParser(oid, format);

// В режиме разработки модули перезагружаются, поэтому пул хранится глобально:
// иначе каждая правка кода открывала бы новые подключения.
const globalForDb = globalThis as typeof globalThis & { dbPool?: Pool };

function createPool(): Pool {
  const { DATABASE_URL } = parseServerEnv(process.env);
  const pool = new Pool({
    connectionString: DATABASE_URL,
    types: { getTypeParser },
    keepAlive: true,
    // Издалека новое подключение к Neon идёт около двух секунд, а запрос — 0,15,
    // поэтому открытые не закрываем. На Vercel простой короткий, база там рядом.
    idleTimeoutMillis: process.env.VERCEL ? 5_000 : 300_000,
  });

  // Без обработчика обрыв простаивающего подключения завершил бы процесс.
  pool.on("error", (error) => {
    console.error("Обрыв простаивающего подключения к БД:", error.message);
  });

  // На Vercel закрывает простаивающие подключения до остановки функции.
  attachDatabasePool(pool);

  return pool;
}

export function getPool(): Pool {
  globalForDb.dbPool ??= createPool();
  return globalForDb.dbPool;
}

const READY = 5;

/** Открывает подключения заранее, чтобы их не ждал первый посетитель. */
export async function warmPool(): Promise<void> {
  const pool = getPool();
  await Promise.allSettled(Array.from({ length: READY }, () => pool.query("SELECT 1")));
}
