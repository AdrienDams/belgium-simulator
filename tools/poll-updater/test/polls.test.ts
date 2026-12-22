import { describe, expect, it } from 'vitest';
import { parties } from '../../../core/test-fixtures';
import { parsePollingPage } from '../src/polls';
import { FIXTURE } from './helpers';

describe('parsePollingPage (fixture)', () => {
	const page = parsePollingPage(FIXTURE, parties);

	it('reads every row of the three regional tables', () => {
		expect(page.regions.flanders.length).toBeGreaterThan(10);
		expect(page.regions.wallonia.length).toBe(page.regions.flanders.length);
		expect(page.regions.brussels.length).toBeGreaterThan(10);
	});

	it('reads the latest Flemish row', () => {
		const [latest] = page.regions.flanders;
		expect(latest).toMatchObject({
			pollster: 'Ipsos',
			clients: ['Le Soir', 'RTL TVI', 'Het Laatste Nieuws', 'VTM'],
			fieldwork: { start: '2026-12-12', end: '2026-12-16' },
			sampleSize: 1000,
			shares: {
				nva: 22.2,
				vb: 30,
				vooruit: 16.3,
				cdv: 13,
				anders: 3.8,
				'pvda-ptb': 6.9,
				groen: 6.6,
				others: 1.2
			}
		});
	});

	it('leaves out parties shown as a dash and sums columns of the same party', () => {
		const [december, september] = page.regions.brussels;
		expect(december?.shares).toEqual({
			mr: 16.6,
			ps: 15.9,
			'pvda-ptb': 24,
			ecolo: 7.7,
			le: 10.7,
			defi: 5.4
		});
		// PTB 21.4 + PVDA 1.8, and Others 1.4 + TFA 1.3.
		expect(september?.shares['pvda-ptb']).toBe(23.2);
		expect(september?.shares.others).toBe(2.7);
		expect(page.regions.wallonia[0]?.shares.defi).toBeUndefined();
	});

	it('resolves citations, including named refs defined elsewhere', () => {
		const [december] = page.regions.brussels;
		expect(december?.sources.map((s) => s.date)).toEqual(['2026-12-19', '2026-12-18']);
		const september = page.regions.flanders[1];
		expect(september?.sources[0]).toMatchObject({
			url: expect.stringContaining('lesoir.be'),
			publisher: 'Le Soir',
			date: '2026-09-18'
		});
	});

	it('reads the seat projections', () => {
		const [latest] = page.projections;
		expect(latest?.fieldwork).toEqual({ start: '2026-09-08', end: '2026-09-15' });
		expect(latest?.seats).toMatchObject({ nva: 22, vb: 26, 'pvda-ptb': 23, defi: 1, others: 0 });
		expect(Object.values(latest?.seats ?? {}).reduce((a, b) => a + b, 0)).toBe(150);
	});
});
