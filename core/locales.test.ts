import { describe, expect, it } from 'vitest';
import { isLocale, LOCALES, negotiateLocale } from './locales';

describe('negotiateLocale', () => {
	it('matches on the primary language subtag', () => {
		expect(negotiateLocale(['fr-BE', 'en'])).toBe('fr');
		expect(negotiateLocale(['nl_BE'])).toBe('nl');
		expect(negotiateLocale(['DE-de'])).toBe('de');
	});

	it('skips unsupported languages and falls back to English', () => {
		expect(negotiateLocale(['es-ES', 'nl'])).toBe('nl');
		expect(negotiateLocale(['ja', 'it'])).toBe('en');
		expect(negotiateLocale([])).toBe('en');
	});
});

describe('isLocale', () => {
	it('accepts only supported locales', () => {
		for (const locale of LOCALES) expect(isLocale(locale)).toBe(true);
		expect(isLocale('es')).toBe(false);
		expect(isLocale(undefined)).toBe(false);
	});
});
