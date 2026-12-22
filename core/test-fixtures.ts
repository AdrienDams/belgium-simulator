/** Shared helpers for unit tests: the real data files plus synthetic polls. */
import baselineJson from '../data/baseline-2024.json';
import constituenciesJson from '../data/constituencies.json';
import partiesJson from '../data/parties.json';
import { REGIONS, type Region } from './constants';
import { BaselineSchema, ConstituenciesSchema, PartiesSchema, type Poll } from './schema';

export const parties = PartiesSchema.parse(partiesJson).sort((a, b) => a.order - b.order);
export const constituencies = ConstituenciesSchema.parse(constituenciesJson);
export const baseline = BaselineSchema.parse(baselineJson);

/** 2024 vote share (percent) of every party in a region. */
function baselineRegionShares(region: Region): Record<string, number> {
	const votes: Record<string, number> = {};
	let total = 0;
	for (const constituency of constituencies.filter((c) => c.region === region)) {
		for (const [id, value] of Object.entries(
			baseline.constituencies[constituency.id]?.votes ?? {}
		)) {
			votes[id] = (votes[id] ?? 0) + value;
			total += value;
		}
	}
	const shares: Record<string, number> = {};
	for (const [id, value] of Object.entries(votes)) shares[id] = (value / total) * 100;
	return shares;
}

/** A poll whose regional shares equal the 2024 results, so a correct swing gives the 2024 seats. */
export function pollFrom2024(overrides: Partial<Poll> = {}): Poll {
	const regions = {} as Poll['regions'];
	for (const region of REGIONS) {
		regions[region] = {
			sampleSize: 1000,
			shares: baselineRegionShares(region),
			sources: []
		};
	}
	return {
		schemaVersion: 1,
		id: 'test-2024-06-09',
		pollster: 'Test',
		clients: [],
		fieldwork: { start: '2024-06-09', end: '2024-06-09' },
		published: { date: '2024-06-10', basis: 'article' },
		regions,
		projection: null,
		wikipedia: { title: 'Test', revisionId: 1, url: 'https://en.wikipedia.org/wiki/Test' },
		retrievedAt: '2026-12-21T00:00:00Z',
		...overrides
	};
}
