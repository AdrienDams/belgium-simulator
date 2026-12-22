import { describe, expect, it } from 'vitest';
import { FIXTURE, replaceOnce, update } from './helpers';

/** The Brussels row of the December 2026 Ipsos poll starts with its sample size, 561. */
const withoutBrusselsMr = replaceOnce(FIXTURE, '|561\n|16.6%', '|561\n|–');

const decemberProjection = [
	'|{{opdrts|12|16|Dec|2026|year}}',
	'|Ipsos<ref name="test-dec-seats">{{Cite web |title=Test |url=https://example.org/seats |publisher=Le Soir |publication-date=20 December 2026}}</ref>',
	"|''Le Soir'', ''RTL TVI'', ''Het Laatste Nieuws'', ''VTM''",
	...[
		'21',
		'29',
		'14',
		'17',
		'27',
		'9',
		'15',
		'12',
		'1',
		'3',
		'1',
		'1',
		'0',
		'8',
		'71',
		'79',
		'8'
	].map((v) => `|${v}`),
	'|-',
	''
].join('\n');
const withDecemberProjection = replaceOnce(
	FIXTURE,
	'|{{opdrts|8|15|Sep|2026|year}}\n|Ipsos<ref name="LeSoir-2026-09-19-seats"',
	`${decemberProjection}|{{opdrts|8|15|Sep|2026|year}}\n|Ipsos<ref name="LeSoir-2026-09-19-seats"`
);

describe('computeUpdate', () => {
	it('selects the December 2026 Ipsos poll from the fixture', () => {
		const { status, poll, skipped } = update(FIXTURE);
		expect(status).toBe('updated');
		expect(skipped).toEqual([]);
		expect(poll).toMatchObject({
			id: 'ipsos-2026-12-16',
			pollster: 'Ipsos',
			fieldwork: { start: '2026-12-12', end: '2026-12-16' },
			published: { date: '2026-12-18', basis: 'article' },
			projection: null
		});
		expect(poll.regions.brussels.sampleSize).toBe(561);
		expect(poll.wikipedia.url).toBe(
			'https://en.wikipedia.org/w/index.php?title=Opinion_polling_for_the_2029_Belgian_elections&oldid=1392667863'
		);
	});

	it('attaches a projection from the same pollster and fieldwork', () => {
		const { poll } = update(withDecemberProjection);
		expect(poll.projection?.seats.vb).toBe(29);
		expect(poll.projection?.published).toEqual({ date: '2026-12-20', basis: 'article' });
	});

	it('falls back to the latest complete poll and its projection', () => {
		const { poll, skipped } = update(withoutBrusselsMr);
		expect(poll.id).toBe('ipsos-2026-09-15');
		expect(poll.published).toEqual({ date: '2026-09-18', basis: 'article' });
		expect(poll.projection?.seats).toMatchObject({ nva: 22, vb: 26, mr: 13, ps: 19 });
		expect(poll.projection?.published.date).toBe('2026-09-19');
		expect(skipped).toEqual([
			{ key: 'ipsos|2026-12-12|2026-12-16', reasons: ['brussels: no figure for mr'] }
		]);
	});

	it('fails on a column it does not know', () => {
		const changed = replaceOnce(FIXTURE, '[[Team Fouad Ahidar|TFA]]', '[[New Party|NP]]');
		expect(() => update(changed)).toThrow(/unknown column "NP" in the Brussels table/);
	});

	it('fails on a value it cannot read', () => {
		const changed = replaceOnce(FIXTURE, '|style="background:#e8e8e8"|22.2%', '|22.2 pct');
		expect(() => update(changed)).toThrow(/cannot read "22.2 pct" as a number/);
	});

	it('fails when a projection does not add up to 150', () => {
		const changed = replaceOnce(
			withoutBrusselsMr,
			"|''Le Soir'', ''RTL TVI'', ''Het Laatste Nieuws'', ''VTM''\n|22\n",
			"|''Le Soir'', ''RTL TVI'', ''Het Laatste Nieuws'', ''VTM''\n|30\n"
		);
		expect(() => update(changed)).toThrow(/projection has 158 seats, not 150/);
	});

	it('refuses to go back to an older poll', () => {
		const current = update(FIXTURE).poll;
		expect(() => update(withoutBrusselsMr, current)).toThrow(
			/refusing to replace ipsos-2026-12-16/
		);
	});

	it('reports no change when only the revision or retrieval time differ', () => {
		const current = update(FIXTURE).poll;
		const previous = {
			...current,
			retrievedAt: '2026-12-01T00:00:00.000Z',
			wikipedia: { ...current.wikipedia, revisionId: 1 }
		};
		expect(update(FIXTURE, previous)).toMatchObject({ status: 'unchanged', poll: previous });
	});
});
