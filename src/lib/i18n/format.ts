import type { Locale } from '#core/locales.ts';
import type { MessageParams } from './types.ts';

const PLACEHOLDER = /\{(\w+)\}/g;

/** Replaces `{name}` placeholders. Unknown placeholders are left as they are, so mistakes stay visible. */
export function interpolate(template: string, params: MessageParams = {}): string {
	return template.replace(PLACEHOLDER, (match, name: string) =>
		name in params ? String(params[name]) : match
	);
}

/** Names of the placeholders used in a message. */
export function placeholders(template: string): string[] {
	return [...template.matchAll(PLACEHOLDER)].map((m) => m[1] ?? '').sort();
}

const pluralRules = new Map<Locale, Intl.PluralRules>();

/** The CLDR plural category for `count`, reduced to the two forms the catalogues provide. */
export function pluralCategory(locale: Locale, count: number): 'one' | 'other' {
	let rules = pluralRules.get(locale);
	if (!rules) {
		rules = new Intl.PluralRules(locale);
		pluralRules.set(locale, rules);
	}
	return rules.select(count) === 'one' ? 'one' : 'other';
}

function utcDate(iso: string): Date | null {
	const [y, m, d] = iso.split('-').map(Number);
	return y && m && d ? new Date(Date.UTC(y, m - 1, d)) : null;
}

function longDate(locale: Locale): Intl.DateTimeFormat {
	return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });
}

/** Formats an ISO date (YYYY-MM-DD) as a long date, without time zone shifts. */
export function formatIsoDate(locale: Locale, iso: string): string {
	const date = utcDate(iso);
	return date ? longDate(locale).format(date) : iso;
}

/** Formats two ISO dates as a compact range, e.g. "December 12 – 16, 2026" or "12–16 décembre 2026". */
export function formatIsoDateRange(locale: Locale, start: string, end: string): string {
	const from = utcDate(start);
	const to = utcDate(end);
	if (!from || !to) return `${start} – ${end}`;
	return longDate(locale).formatRange(from, to);
}

/** Formats a number with the locale's separators. */
export function formatNumber(locale: Locale, value: number): string {
	return new Intl.NumberFormat(locale).format(value);
}

/** Joins items as a list ("A, B and C"). */
export function formatList(locale: Locale, items: readonly string[]): string {
	return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(items);
}
