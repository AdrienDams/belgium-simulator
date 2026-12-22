import { page } from '$app/state';
import { DEFAULT_LOCALE, type Locale } from '#core/locales.ts';
import type { Localized } from '#core/schema.ts';
import {
	formatIsoDate,
	formatIsoDateRange,
	formatList,
	formatNumber,
	interpolate,
	pluralCategory
} from './format.ts';
import type { MessageKey, MessageParams, Messages, PluralKey } from './types.ts';

/*
 * The catalogue for the current language comes from the `[lang]` layout's load function, so each
 * page only ships its own language. Reading `page.data` keeps every string reactive when the
 * language changes. These helpers must be called while a component renders or from the browser.
 */

export function locale(): Locale {
	return page.data.locale ?? DEFAULT_LOCALE;
}

function messages(): Messages | undefined {
	return page.data.messages;
}

/** Translates a key, filling `{placeholders}` from `params`. */
export function t(key: MessageKey, params?: MessageParams): string {
	const template = messages()?.[key];
	return template === undefined ? key : interpolate(template, params);
}

/** Translates a key with `_one` / `_other` forms; `{count}` is set to the formatted count. */
export function tn(key: PluralKey, count: number, params?: MessageParams): string {
	const lang = locale();
	const form = `${key}_${pluralCategory(lang, count)}` as MessageKey;
	return t(form, { count: formatNumber(lang, count), ...params });
}

/** Picks the current language from a `{ en, fr, nl, de }` value in the data files. */
export function pick(value: Localized): string {
	return value[locale()];
}

export function date(iso: string): string {
	return formatIsoDate(locale(), iso);
}

export function dateRange(start: string, end: string): string {
	return formatIsoDateRange(locale(), start, end);
}

export function list(items: readonly string[]): string {
	return formatList(locale(), items);
}
