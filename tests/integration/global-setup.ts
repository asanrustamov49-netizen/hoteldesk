import { runner } from "node-pg-migrate";

export default async function applyMigrations() {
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
}
