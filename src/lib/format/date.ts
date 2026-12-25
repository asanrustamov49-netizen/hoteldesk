const timeZone = "Asia/Bishkek";

const todayFormat = new Intl.DateTimeFormat("ru", {
  timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
});
const momentFormat = new Intl.DateTimeFormat("ru", {
  timeZone,
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** «Пятница, 25 декабря» по времени Бишкека. */
export function formatToday(now: Date): string {
  const text = todayFormat.format(now);
  return text[0].toUpperCase() + text.slice(1);
}

export const formatMoment = (at: Date) => momentFormat.format(at);
