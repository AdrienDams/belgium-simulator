import { describe, expect, it } from 'vitest';
import {
	parseCitationDate,
	parseFieldwork,
	parseNumber,
	parseTable,
	plainText,
	splitCell,
	splitTopLevel,
	WikitextError
} from '../src/wikitext';

describe('parseFieldwork', () => {
	it.each([
		['{{opdrts|8|15|Sep|2026|year}}', '2026-09-08', '2026-09-15'],
		['{{opdrts||23|May|2025|year}}', '2025-05-23', '2025-05-23'],
		['{{opdrts|27|3|Jun|2025|year}}', '2025-05-27', '2025-06-03'],
		['{{opdrts|9|5|Jan|2026|year}}', '2025-12-09', '2026-01-05'],
		['{{opdrts|28|Nov|3|Dec|2026|year}}', '2026-11-28', '2026-12-03'],
		['12-16 Dec 2026', '2026-12-12', '2026-12-16'],
		['12–16 Dec 2026', '2026-12-12', '2026-12-16'],
		['28 Nov – 3 Dec 2026', '2026-11-28', '2026-12-03'],
		['28 Dec 2026 – 3 Jan 2027', '2026-12-28', '2027-01-03'],
		['16 Dec 2026<ref name="x" />', '2026-12-16', '2026-12-16']
	])('reads %s', (cell, start, end) => {
		expect(parseFieldwork(cell)).toEqual({ start, end });
	});

	it('rejects what it cannot read', () => {
		expect(() => parseFieldwork('December 2026')).toThrow(WikitextError);
		expect(() => parseFieldwork('{{opdrts|31|31|Feb|2026|year}}')).toThrow(WikitextError);
	});
});

describe('parseNumber', () => {
	it('reads percentages, counts and dashes', () => {
		expect(parseNumber("'''30.0%'''", 'x')).toBe(30);
		expect(parseNumber('1,000', 'x')).toBe(1000);
		expect(parseNumber(' -', 'x')).toBeNull();
		expect(parseNumber('–', 'x')).toBeNull();
		expect(parseNumber('', 'x')).toBeNull();
	});

	it('throws on anything else', () => {
		expect(() => parseNumber('22,2', 'Flanders')).toThrow(/Flanders/);
		expect(() => parseNumber('abc', 'x')).toThrow(WikitextError);
	});
});

describe('cells and tables', () => {
	it('strips attributes but not links, templates or refs', () => {
		const content = (cell: string) => splitCell(cell).content;
		expect(content('style="background:#e8e8e8"|22.2%')).toBe('22.2%');
		expect(content('style="background:{{party color|PS}}4d; color: black;"|28.1%')).toBe('28.1%');
		expect(content('[[Ecolo|Eco]]')).toBe('[[Ecolo|Eco]]');
		expect(content('Ipsos<ref>{{Cite web |url=https://a.b}}</ref>')).toBe(
			'Ipsos<ref>{{Cite web |url=https://a.b}}</ref>'
		);
	});

	it('splits only at the top level', () => {
		expect(splitTopLevel('a||[[b|c]]||{{d|e}}', '||')).toEqual(['a', '[[b|c]]', '{{d|e}}']);
	});

	it('turns cell wikitext into plain text', () => {
		expect(plainText("[[Workers' Party of Belgium|PVDA/<br />PTB]]")).toBe('PVDA/PTB');
		expect(plainText("''Le Soir'', ''VTM''<ref name=\"a\" />")).toBe('Le Soir, VTM');
		expect(plainText('{{abbr|Maj.|N-VA, MR}}')).toBe('Maj.');
	});

	it('parses a small table with inline cells and two header rows', () => {
		const table = parseTable(
			[
				'{| class="wikitable"',
				'! rowspan="2"|Date',
				'! [[A party|A]] !! B',
				'|-',
				'! style="background:red"|',
				'! style="background:blue"|',
				'|-',
				'| 1 Jan 2026 || 10% || 20%',
				'|-',
				'|2 Jan 2026',
				'|style="x"|11%',
				'|21%',
				'|}'
			].join('\n')
		);
		expect(table.headers).toEqual(['Date', '[[A party|A]]', 'B']);
		expect(table.rows.map((r) => r.map((c) => c.text))).toEqual([
			['1 Jan 2026', '10%', '20%'],
			['2 Jan 2026', '11%', '21%']
		]);
	});

	it('records colspan so annotation rows can be recognised', () => {
		const table = parseTable(
			[
				'{|',
				'! Date !! A !! B',
				'|-',
				'|1 Jan 2026',
				'| colspan="2" |A changes its name',
				'|}'
			].join('\n')
		);
		expect(table.rows[0]?.[1]).toEqual({ text: 'A changes its name', colspan: 2 });
	});
});

describe('parseCitationDate', () => {
	it('reads the formats used in citations', () => {
		expect(parseCitationDate('18 September 2026')).toBe('2026-09-18');
		expect(parseCitationDate('2026-12-19')).toBe('2026-12-19');
		expect(parseCitationDate('September 18, 2026')).toBe('2026-09-18');
		expect(parseCitationDate('')).toBeUndefined();
		expect(parseCitationDate('soon')).toBeUndefined();
		expect(() => parseCitationDate('2026-13-01')).toThrow(WikitextError);
	});
});
