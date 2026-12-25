import { readFile } from "node:fs/promises";
import { runner } from "node-pg-migrate";
import { Client } from "pg";

/** Миграции и чистые демо-гостиницы. Дальше каждый файл создаёт свои данные. */
export default async function prepareDatabase() {
  const databaseUrl = process.env.DATABASE_URL_UNPOOLED;
  if (!databaseUrl) {
    throw new Error(
      "Нет DATABASE_URL_UNPOOLED. Создайте .env.test.local по образцу .env.example",
    );
  }
  await runner({
    databaseUrl,
    dir: "db/migrations",
    direction: "up",
    migrationsTable: "pgmigrations",
    log: () => {},
  });

  const client = new Client(databaseUrl);
  await client.connect();
  const seed = await readFile("db/seeds/demo.sql", "utf8");
  await client.query(`TRUNCATE hotels, users, login_attempts CASCADE; ${seed}`);
  await client.end();
}
