import { countNights } from "@/lib/dates";

const dayFormat = new Intl.DateTimeFormat("ru", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
});
const plurals = new Intl.PluralRules("ru");

const plural = (n: number, one: string, few: string, many: string) => {
  const rule = plurals.select(n);
  return `${n} ${rule === "one" ? one : rule === "few" ? few : many}`;
};

/** «25 декабря» из YYYY-MM-DD. */
export const formatDay = (date: string) => dayFormat.format(Date.parse(date));

export const formatNights = (from: string, to: string) =>
  plural(countNights(from, to), "ночь", "ночи", "ночей");

export const formatPeople = (n: number) => plural(n, "гость", "гостя", "гостей");
export const formatStays = (n: number) => plural(n, "раз", "раза", "раз");
