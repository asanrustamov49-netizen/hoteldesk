/** «(555)-12-34-56», «0555 12-34-56» и «996555123456» → «+996555123456»; иначе null. */
export function normalizePhone(value: string): string | null {
  const digits = value.replace(/[\s()-]/g, "");
  const phone = /^0\d{9}$/.test(digits)
    ? `+996${digits.slice(1)}`
    : /^\d{9}$/.test(digits)
      ? `+996${digits}`
      : /^996\d{9}$/.test(digits)
        ? `+${digits}`
        : digits;
  return /^\+[1-9]\d{8,14}$/.test(phone) ? phone : null;
}

const group = (digits: string) =>
  digits.replace(
    /^(\d{1,3})(\d{1,2})?(\d{1,2})?(\d{1,2})?$/,
    (_, code: string, ...pairs: (string | undefined)[]) =>
      pairs[0]
        ? [`(${code})`, ...pairs.slice(0, 3).filter(Boolean)].join("-")
        : `(${code}`,
  );

/** Номер другой страны начинается с «+» и не с «+996». */
export const isForeign = (value: string) => {
  const start = value.trim().slice(0, 4);
  return start.startsWith("+") && !"+996".startsWith(start);
};

/** Расставляет скобки и чёрточки по мере набора: 202020220 → (202)-02-02-20. */
export function maskPhone(value: string): string {
  if (isForeign(value)) return value.replace(/[^\d+\s()-]/g, "").slice(0, 20);
  const isFull = value.trim().startsWith("+996");
  if (value.trim().startsWith("+") && !isFull) return value.trim();
  let digits = value.replace(/\D/g, "");
  if (isFull || /^996\d{9}/.test(digits)) digits = digits.slice(3);
  // Ноль перед кодом набирают по привычке, вместе с +996 он не нужен.
  digits = digits.replace(/^0(?=[1-9])/, "");
  // Код страны вводят и без плюса: ждём номер целиком.
  if (digits.length > 9 && digits.startsWith("996")) return digits.slice(0, 12);
  return group(digits.slice(0, 9));
}

/** «+996 (555)-12-34-56»; номера других стран не меняет. */
export const formatPhone = (phone: string): string =>
  /^\+996\d{9}$/.test(phone) ? `+996 ${group(phone.slice(4))}` : phone;
