/** Trims and collapses runs of whitespace. */
export const cleanText = (s: string) => s.trim().replace(/\s+/g, ' ');

/** Lower case by Turkish rules, where I pairs with ı and İ with i. */
export const nameKey = (name: string) => cleanText(name).toLocaleLowerCase('tr');

/** Not by Turkish rules: there, I would become ı and the address would not match. */
export const emailKey = (email: string) => email.trim().toLowerCase();

/** Quantities have at most two decimals. Rounding also removes floating point drift. */
export const roundQuantity = (n: number) => Math.round(n * 100) / 100;
