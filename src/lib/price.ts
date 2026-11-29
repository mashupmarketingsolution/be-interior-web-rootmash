const toLatinDigits = (value: string) => value.replace(/[০-৯]/g, d => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

/** Reads "250000", "2,50,000" or "২,৫০,০০০" as a number; anything else is 0. */
export const parsePrice = (price: unknown) => Number(toLatinDigits(String(price ?? "")).replace(/[^\d.]/g, "")) || 0;

/** Admin check: digits with optional commas only, and more than zero. */
export function validatePrice(price: unknown): true | string {
  const text = toLatinDigits(String(price ?? "").trim());
  if (!text) return true; // the field's required() rule reports empty values
  return /^\d+(,\d+)*$/.test(text) && parsePrice(text) > 0
    ? true
    : "Enter only the amount, more than 0. Example: 250000 or 2,50,000";
}

/** Key used to match packages, whatever capitals or spaces the admin typed. */
export const packageId = (name?: string) => (name ?? "").trim().toLowerCase();

/** Name as shown to people. */
export const packageLabel = (name?: string) => (name ? name.charAt(0).toUpperCase() + name.slice(1) : "");
