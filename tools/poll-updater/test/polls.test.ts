import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { hasChanged, latestPoll } from '../src/polls';

const PAGE = readFileSync(
	join(import.meta.dirname, 'fixtures/polling-2029-rev1392667863.wikitext'),
	'utf8'
);

const read = (wikitext: string) =>
	latestPoll({
		title: 'Opinion polling for the 2029 Belgian elections',
		revisionId: 1392667863,
		wikitext
	});

/** Replaces exactly one occurrence of `find` in the saved page. */
function edit(find: string, replacement: string, page = PAGE): string {
	const parts = page.split(find);
	expect(parts).toHaveLength(2);
	return parts.join(replacement);
}

/** The Brussels row of the December 2026 poll starts with its sample size, 561. */
const withoutBrusselsMr = edit('|561\n|16.6%', '|561\n|–');

it('reads the latest poll', () => {
	expect(read(PAGE)).toEqual({
		skipped: [],
		poll: {
			id: 'ipsos-2026-12-16',
			pollster: 'Ipsos',
			clients: ['Le Soir', 'RTL TVI', 'Het Laatste Nieuws', 'VTM'],
			fieldwork: { start: '2026-12-12', end: '2026-12-16' },
			published: '2026-12-18',
			shares: {
				flanders: {
					nva: 22.2,
					vb: 30,
					vooruit: 16.3,
					cdv: 13,
					anders: 3.8,
					'pvda-ptb': 6.9,
					groen: 6.6,
					others: 1.2
				},
				wallonia: { mr: 21.6, ps: 28.1, le: 14.8, 'pvda-ptb': 24.5, ecolo: 7.2, others: 3.8 },
				brussels: { mr: 16.6, ps: 15.9, 'pvda-ptb': 24, ecolo: 7.7, le: 10.7, defi: 5.4 }
			},
			projection: null,
			wikipedia:
				'https://en.wikipedia.org/w/index.php?title=Opinion_polling_for_the_2029_Belgian_elections&oldid=1392667863'
		}
	});
});

it('falls back to the latest complete poll, with its projection', () => {
	const { poll, skipped } = read(withoutBrusselsMr);
	expect(skipped).toEqual(['ipsos 2026-12-12 to 2026-12-16: brussels: no figure for mr']);
	expect(poll).toMatchObject({ id: 'ipsos-2026-09-15', published: '2026-09-18' });
	// The two columns of a party are added up: PTB 21.4 and PVDA 1.8, Others 1.4 and TFA 1.3.
	expect(poll.shares.brussels).toMatchObject({ 'pvda-ptb': 23.2, others: 2.7 });
	expect(poll.projection).toMatchObject({
		published: '2026-09-19',
		seats: { nva: 22, vb: 26, mr: 13, ps: 19 }
	});
});

it('fails on a column, a value or a projection it cannot trust', () => {
	expect(() => read(edit('[[Team Fouad Ahidar|TFA]]', '[[New Party|NP]]'))).toThrow(
		'unknown column "NP" in the Brussels table'
	);
	expect(() => read(edit('|style="background:#e8e8e8"|22.2%', '|22.2 pct'))).toThrow(
		'cannot read "22.2 pct" as a number'
	);
	const clients = "|''Le Soir'', ''RTL TVI'', ''Het Laatste Nieuws'', ''VTM''\n";
	expect(() => read(edit(`${clients}|22\n`, `${clients}|30\n`, withoutBrusselsMr))).toThrow(
		'projection has 158 seats, not 150'
	);
});

it('reports a change only when the figures differ, and refuses an older poll', () => {
	const { poll } = read(PAGE);
	expect(hasChanged({ ...poll, wikipedia: 'https://example.org' }, poll)).toBe(false);
	expect(hasChanged({ ...poll, published: null }, poll)).toBe(true);
	expect(() => hasChanged(read(withoutBrusselsMr).poll, poll)).toThrow(
		'refusing to replace ipsos-2026-12-16'
	);
});
