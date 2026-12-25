import { getUser } from "@/modules/auth/server/current-user";
import { getNoticeKey, listNotices } from "@/modules/desk/server/notices";

/** Шапка раз в минуту узнаёт, появилось ли новое. Имён и телефонов в ответе нет. */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const user = await getUser();
  if (!user) return Response.json(null, { status: 401, headers });
  return Response.json({ key: getNoticeKey(await listNotices(user.hotel.id)) }, { headers });
}
