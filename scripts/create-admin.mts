// npm run admin:create -- 0555123456 "Имя"
// Создаёт администратора обеих гостиниц или задаёт ему новый пароль.
import { randomBytes } from "node:crypto";
import pg from "pg";
import { hashPassword } from "../src/lib/auth/password.ts";
import { normalizePhone } from "../src/lib/format/phone.ts";

const [rawPhone = "", name = ""] = process.argv.slice(2);
const phone = normalizePhone(rawPhone);
if (!phone || !name.trim()) {
  console.error('Нужны телефон и имя: npm run admin:create -- 0555123456 "Имя"');
  process.exit(1);
}

const password = randomBytes(9).toString("base64url");
const client = new pg.Client(process.env.DATABASE_URL_UNPOOLED);
await client.connect();
try {
  await client.query("BEGIN");
  const { rows } = await client.query(
    `INSERT INTO users (name, phone, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (phone) DO UPDATE
       SET password_hash = excluded.password_hash, is_active = true
     RETURNING id`,
    [name.trim(), phone, await hashPassword(password)],
  );
  await client.query("DELETE FROM sessions WHERE user_id = $1", [rows[0].id]);
  const members = await client.query(
    `INSERT INTO hotel_members (user_id, hotel_id, role)
     SELECT $1, id, 'admin' FROM hotels
     ON CONFLICT (user_id, hotel_id) DO UPDATE SET role = 'admin'`,
    [rows[0].id],
  );
  if (!members.rowCount) throw new Error("Сначала выполните npm run db:seed");
  await client.query("COMMIT");
  console.log(`Телефон: ${phone}\nПароль: ${password}\nСохраните пароль: он показан один раз.`);
} finally {
  await client.end();
}
