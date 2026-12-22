import { isLocale, type Locale } from '#core/locales.ts';

const KEY = 'belgium-simulator.lang';

/** The language the visitor picked with the language switcher, if any. */
export function readStoredLocale(): Locale | null {
	try {
		const value = localStorage.getItem(KEY);
		return isLocale(value) ? value : null;
	} catch {
		return null;
	}
}

export function storeLocale(locale: Locale): void {
	try {
		localStorage.setItem(KEY, locale);
	} catch {
		// Storage can be unavailable (private mode, blocked cookies); the choice then lasts for the visit.
	}
}
