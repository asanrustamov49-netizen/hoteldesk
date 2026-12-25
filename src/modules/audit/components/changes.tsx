import type { AuditLine } from "../server/audit";

const fieldNames: Record<string, string> = {
  from: "Заезд",
  to: "Выезд",
  price: "Цена",
  roomBefore: "Прежний номер",
  retention: "Удержание",
  debt: "Остаток",
  service: "Услуга",
  quantity: "Количество",
  amount: "Сумма",
  method: "Способ",
  isActive: "Доступна",
  role: "Роль",
  canEnter: "Может входить",
  name: "Название",
  city: "Город",
  address: "Адрес",
  phone: "Телефон",
  checkIn: "Час заезда",
  checkOut: "Час выезда",
};
const valueNames: Record<string, string> = {
  cash: "наличные",
  card: "карта",
  transfer: "перевод",
  admin: "администратор",
  reception: "ресепшен",
  true: "да",
  false: "нет",
};
const show = (value: unknown) => valueNames[String(value)] ?? String(value ?? "—");

/** Старое и новое значение; то, что не изменилось, не показывается. */
export function Changes({ line }: { line: Pick<AuditLine, "changes" | "reason"> }) {
  const parts = Object.entries(line.changes ?? {}).flatMap(([key, value]) => {
    const name = fieldNames[key];
    if (!name) return [];
    if (!Array.isArray(value)) return [`${name}: ${show(value)}`];
    const [before, after] = value.map(show);
    return before === after ? [] : [`${name}: ${before} → ${after}`];
  });
  if (line.reason) parts.push(`Причина: ${line.reason}`);
  if (!parts.length) return null;
  return <span className="block text-sm">{parts.join(". ")}</span>;
}
