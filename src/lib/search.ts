/**
 * Arabic-aware search normalisation.
 *
 * One helper, used by every search path: the mock repository today, and the
 * Supabase adapter through the matching SQL function `normalize_arabic()` in
 * schema.sql (same rules, so a term normalised in TypeScript matches a column
 * normalised in Postgres).
 *
 * The rules, and why each one:
 *   - tashkeel and tatweel are decoration: "أَحْمَد" and "أحمد" are the same name.
 *   - alef forms: ا أ إ آ ٱ are the same letter typed with different hamza habits.
 *   - teh marbuta and heh: ة is written ه at the end of many words in Egyptian text.
 *   - yeh forms: ى and ي are the same letter; people type whichever the keyboard gives.
 * Latin text is lowercased, and whitespace is collapsed.
 */
const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const TATWEEL = /\u0640/g;
const ALEF = /[\u0622\u0623\u0625\u0671]/g; // آ أ إ ٱ  -> ا
const YEH = /\u0649/g; // ى -> ي
const TEH_MARBUTA = /\u0629/g; // ة -> ه

export function normalizeArabic(value: string): string {
  return value
    .normalize('NFC')
    .replace(TASHKEEL, '')
    .replace(TATWEEL, '')
    .replace(ALEF, '\u0627')
    .replace(YEH, '\u064A')
    .replace(TEH_MARBUTA, '\u0647')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** True when `haystack` contains `needle`, comparing normalised Arabic. */
export function arabicIncludes(haystack: string | null | undefined, needle: string): boolean {
  if (!haystack) return false;
  const normalisedNeedle = normalizeArabic(needle);
  if (!normalisedNeedle) return false;
  return normalizeArabic(haystack).includes(normalisedNeedle);
}
