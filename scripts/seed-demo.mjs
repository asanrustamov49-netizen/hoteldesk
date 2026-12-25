import { readFile } from "node:fs/promises";
import pg from "pg";

const client = new pg.Client(process.env.DATABASE_URL_UNPOOLED);
await client.connect();
try {
  await client.query("BEGIN");
  for (const file of ["demo", "demo-bookings"]) {
    await client.query(await readFile(`db/seeds/${file}.sql`, "utf8"));
  }
  await client.query("COMMIT");
  console.log("Демо-гостиницы, сотрудники и брони готовы.");
} finally {
  await client.end();
}
