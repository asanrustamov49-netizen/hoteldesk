/** «0555 12-34-56» и «996555123456» → «+996555123456»; иначе null. */
export function normalizePhone(value: string): string | null {
  const digits = value.replace(/[\s()-]/g, "");
  const phone = /^0\d{9}$/.test(digits)
    ? `+996${digits.slice(1)}`
    : /^996\d{9}$/.test(digits)
      ? `+${digits}`
      : digits;
  return /^\+[1-9]\d{8,14}$/.test(phone) ? phone : null;
}
