import { expect, it, vi } from 'vitest';
import { date, dateRange, list, t, tn } from './i18n.ts';
import { catalogues } from './messages.ts';

const page = vi.hoisted(() => ({ data: {} }));
vi.mock('$app/state', () => ({ page }));

it('fills placeholders and leaves unknown ones visible', () => {
	page.data = { locale: 'en', messages: catalogues.en };
	expect(t('poll.published', { date: 'today' })).toBe('Published today');
	expect(t('poll.published')).toBe('Published {date}');
});

it('follows the plural rules of the language', () => {
	page.data = { locale: 'en', messages: catalogues.en };
	expect([0, 1, 2].map((n) => tn('party.seats', n))).toEqual(['0 seats', '1 seat', '2 seats']);
	page.data = { locale: 'fr', messages: catalogues.fr };
	expect([0, 1, 2].map((n) => tn('party.seats', n))).toEqual(['0 siège', '1 siège', '2 sièges']);
});

it('formats dates and lists in the language, without shifting the day', () => {
	page.data = { locale: 'fr', messages: catalogues.fr };
	expect(date('2026-12-18')).toBe('18 décembre 2026');
	expect(dateRange('2026-12-12', '2026-12-16')).toMatch(/^12\s*–\s*16 décembre 2026$/);
	expect(list(['A', 'B', 'C'])).toBe('A, B et C');
});
