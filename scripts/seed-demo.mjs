import { readFile } from "node:fs/promises";
import pg from "pg";

const client = new pg.Client(process.env.DATABASE_URL_UNPOOLED);
await client.connect();
try {
  await client.query("BEGIN");
  await client.query(await readFile("db/seeds/demo.sql", "utf8"));
  await client.query("COMMIT");
  console.log("Демо-гостиницы и сотрудники готовы.");
} finally {
  await client.end();
}
