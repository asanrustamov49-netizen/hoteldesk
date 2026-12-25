/** Даты проживания — строки YYYY-MM-DD: у них нет ни времени, ни часового пояса. */
const bishkek = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bishkek" });
const DAY = 86_400_000;

export const getToday = (now = new Date()): string => bishkek.format(now);

const clock = new Intl.DateTimeFormat("ru", {
  timeZone: "Asia/Bishkek",
  hour: "2-digit",
  minute: "2-digit",
});

/** Время в Бишкеке, например «09:05». */
export const getTime = (now = new Date()): string => clock.format(now);

export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

export const countNights = (from: string, to: string): number =>
  (Date.parse(to) - Date.parse(from)) / DAY;

/** Отсекает и чужой формат, и несуществующие дни вроде 31 февраля. */
export function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && addDays(value, 0) === value;
}
