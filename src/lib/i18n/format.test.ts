import { describe, expect, it } from 'vitest';
import {
	formatIsoDate,
	formatIsoDateRange,
	formatNumber,
	interpolate,
	placeholders,
	pluralCategory
} from './format.ts';

describe('interpolate', () => {
	it('fills placeholders and leaves unknown ones visible', () => {
		expect(interpolate('{a} and {b}', { a: 1 })).toBe('1 and {b}');
	});
	it('returns the template unchanged without params', () => {
		expect(interpolate('no placeholders')).toBe('no placeholders');
	});
});

describe('placeholders', () => {
	it('lists placeholder names, sorted', () => {
		expect(placeholders('{seats} of {size}, {needed}')).toEqual(['needed', 'seats', 'size']);
	});
});

describe('pluralCategory', () => {
	it('follows each language’s rules', () => {
		expect(pluralCategory('en', 1)).toBe('one');
		expect(pluralCategory('en', 0)).toBe('other');
		expect(pluralCategory('fr', 0)).toBe('one');
		expect(pluralCategory('fr', 1)).toBe('one');
		expect(pluralCategory('fr', 2)).toBe('other');
		expect(pluralCategory('nl', 1)).toBe('one');
		expect(pluralCategory('de', 2)).toBe('other');
	});
});

describe('formatIsoDate', () => {
	it('formats without shifting the day', () => {
		expect(formatIsoDate('en', '2026-12-18')).toBe('December 18, 2026');
		expect(formatIsoDate('fr', '2026-12-18')).toBe('18 décembre 2026');
		expect(formatIsoDate('nl', '2026-12-01')).toBe('1 december 2026');
		expect(formatIsoDate('de', '2026-12-18')).toBe('18. Dezember 2026');
	});
});

describe('formatIsoDateRange', () => {
	it('shares the month and year when it can', () => {
		expect(formatIsoDateRange('en', '2026-12-12', '2026-12-16')).toMatch(
			/^December 12\s*–\s*16, 2026$/
		);
		expect(formatIsoDateRange('fr', '2026-12-12', '2026-12-16')).toMatch(
			/^12\s*–\s*16 décembre 2026$/
		);
		expect(formatIsoDateRange('nl', '2026-11-28', '2026-12-02')).toContain('2026');
	});
	it('falls back to the raw dates when they are invalid', () => {
		expect(formatIsoDateRange('en', 'x', '2026-12-16')).toBe('x – 2026-12-16');
	});
});

describe('formatNumber', () => {
	it('uses the locale’s decimal separator', () => {
		expect(formatNumber('en', 22.2)).toBe('22.2');
		expect(formatNumber('fr', 22.2)).toBe('22,2');
	});
});
