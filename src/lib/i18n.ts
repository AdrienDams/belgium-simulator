/**
 * Text and dates in the current language. The `[lang]` layout loads the catalogue, so each page only
 * ships its own language. Call these while a component renders, so that the text follows a
 * language switch.
 */
import { page } from '$app/state';
import { DEFAULT_LOCALE, type Locale } from '#core/locales.ts';
import type { Localized } from '#core/schema.ts';
import type { Messages } from './messages.ts';

type MessageKey = keyof Messages;
/** Messages with a `_one` and an `_other` form. */
type PluralKey = 'summary.missing' | 'party.seats' | 'edit.unallocated';

export function locale(): Locale {
	return page.data.locale ?? DEFAULT_LOCALE;
}

/** Translates a key, filling `{placeholders}` from `params`. */
export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
	const message = page.data.messages?.[key] ?? key;
	return message.replace(/\{(\w+)\}/g, (placeholder, name) => String(params[name] ?? placeholder));
}

/** Translates a key in its singular or plural form, and fills `{count}`. */
export function tn(key: PluralKey, count: number): string {
	const form = new Intl.PluralRules(locale()).select(count) === 'one' ? 'one' : 'other';
	return t(`${key}_${form}`, { count });
}

/** Picks the current language from a `{ en, fr, nl, de }` value in the data files. */
export function pick(value: Localized): string {
	return value[locale()];
}

const longDate = () => new Intl.DateTimeFormat(locale(), { dateStyle: 'long', timeZone: 'UTC' });

/** "2026-12-18" as "December 18, 2026". */
export function date(iso: string): string {
	return longDate().format(new Date(iso));
}

/** Two ISO dates as "December 12 – 16, 2026". */
export function dateRange(start: string, end: string): string {
	return longDate().formatRange(new Date(start), new Date(end));
}

/** "A, B and C". */
export function list(items: string[]): string {
	return new Intl.ListFormat(locale()).format(items);
}
