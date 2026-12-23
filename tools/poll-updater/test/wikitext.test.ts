import { describe, expect, it } from 'vitest';
import { parseDates, parseNumber, plainText } from '../src/wikitext';

describe('parseDates', () => {
	it.each([
		['{{opdrts|8|15|Sep|2026|year}}', '2026-09-08', '2026-09-15'],
		['{{opdrts||23|May|2025|year}}', '2025-05-23', '2025-05-23'],
		['{{opdrts|27|3|Jun|2025|year}}', '2025-05-27', '2025-06-03'],
		['{{opdrts|9|5|Jan|2026|year}}', '2025-12-09', '2026-01-05'],
		['12-16 Dec 2026', '2026-12-12', '2026-12-16'],
		['28 Nov – 3 Dec 2026', '2026-11-28', '2026-12-03'],
		['28 Dec – 3 Jan 2027', '2026-12-28', '2027-01-03'],
		['16 December 2026<ref name="x" />', '2026-12-16', '2026-12-16']
	])('reads %s', (cell, start, end) => {
		expect(parseDates(cell)).toEqual({ start, end });
	});

	it('rejects anything else', () => {
		expect(parseDates('December 2026')).toBeNull();
		expect(() => parseDates('{{opdrts|30|31|Feb|2026|year}}')).toThrow('no such date');
	});
});

it('reads numbers and dashes, and rejects anything else', () => {
	expect(parseNumber("style=\"background:{{party color|PS}}4d; color: black;\"|'''28.1%'''")).toBe(
		28.1
	);
	expect(parseNumber('26')).toBe(26);
	expect(parseNumber(' -')).toBeNull();
	expect(parseNumber('–')).toBeNull();
	expect(() => parseNumber('22,2')).toThrow('cannot read "22,2" as a number');
});

it('turns cells into plain text', () => {
	expect(plainText('class="x" |[[Workers\' Party of Belgium|PVDA/<br />PTB]]')).toBe('PVDA/PTB');
	expect(plainText("''Le Soir'', ''VTM''<ref>{{Cite web |url=https://a.b}}</ref>")).toBe(
		'Le Soir, VTM'
	);
	expect(plainText('{{abbr|Maj.|N-VA, MR}}')).toBe('Maj.');
});
