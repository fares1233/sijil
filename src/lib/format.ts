/** Locale-aware formatting. Digits stay Latin in both languages so tables align. */

const LOCALE_TAG: Record<string, string> = {
  ar: 'ar-EG-u-nu-latn',
  en: 'en-GB-u-nu-latn',
};

function tag(locale: string) {
  return LOCALE_TAG[locale] ?? 'en-GB-u-nu-latn';
}

export function formatAmount(value: number | null, locale: string) {
  if (value === null || value === undefined) return '—';
  return new Intl.NumberFormat(tag(locale), {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 0,
  }).format(value);
}

/** A money figure short enough for an axis tick: 12.5k rather than 12,500. */
export function formatAmountCompact(value: number, locale: string) {
  return new Intl.NumberFormat(tag(locale), {
    style: 'currency',
    currency: 'EGP',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * `2026-12` as the month label a reader recognises, in their locale.
 *
 * The axis shows the month alone: "ديسمبر 25" reads as the 25th of December,
 * and twelve consecutive months each appear once anyway. The year comes back
 * when it is asked for, which is what the tooltip does.
 */
export function formatMonth(value: string, locale: string, withYear = false) {
  const [year, month] = value.split('-').map(Number);
  if (!year || !month) return value;
  return new Intl.DateTimeFormat(tag(locale), {
    month: 'short',
    ...(withYear ? { year: 'numeric' as const } : {}),
    timeZone: 'Africa/Cairo',
  }).format(new Date(year, month - 1, 1));
}

export function formatNumber(value: number, locale: string) {
  return new Intl.NumberFormat(tag(locale)).format(value);
}

export function formatDate(value: string | null, locale: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(tag(locale), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Cairo',
  }).format(date);
}

export function formatDateTime(value: string | null, locale: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(tag(locale), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Cairo',
  }).format(date);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('');
}
