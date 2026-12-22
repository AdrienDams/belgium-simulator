import { REGION_GROUP, REGIONS, THRESHOLD, type Region } from './constants';
import { dhondt } from './dhondt';
import type { Baseline, Constituency, Party, Poll } from './schema';
import { addSeats, emptySeatMap, type SeatMap } from './seat-map';

export interface SwingInput {
	parties: readonly Party[];
	constituencies: readonly Constituency[];
	baseline: Baseline;
	regions: Poll['regions'];
}

export interface ConstituencyResult {
	id: string;
	region: Region;
	seats: number;
	/** Projected vote share in percent, after rescaling to 100. */
	shares: Record<string, number>;
	/** Seats won in this constituency. */
	allocation: Record<string, number>;
}

export interface SwingResult {
	seats: SeatMap;
	constituencies: ConstituencyResult[];
}

/**
 * Converts regional poll shares into Chamber seats with a proportional swing.
 *
 * For each region and party: ratio = poll share / 2024 share in that region. Each constituency's
 * 2024 share is multiplied by that ratio, the shares are rescaled to 100, and seats are allocated
 * with D'Hondt and the 5 % threshold. Details:
 * - Parties the poll does not report in a region are merged into "others" there.
 * - "Others" counts toward the threshold but cannot win seats, because it is not a real list.
 * - A party with no 2024 result in the region gets its poll share in every constituency.
 * - If the poll gives no "others" figure, the remainder up to 100 % is used.
 */
export function proportionalSwing(input: SwingInput): SwingResult {
	const { parties, constituencies, baseline, regions } = input;
	const others = parties.find((p) => p.isOthers);
	if (!others) throw new Error('no "others" party defined');
	const partyById = new Map(parties.map((p) => [p.id, p]));
	const seats = emptySeatMap(parties.map((p) => p.id));
	const results: ConstituencyResult[] = [];

	for (const region of REGIONS) {
		const shares = regions[region].shares;
		const polled = Object.keys(shares).filter((id) => id !== others.id);
		const polledSet = new Set(polled);
		const pollTotal = polled.reduce((sum, id) => sum + (shares[id] ?? 0), 0);
		const target: Record<string, number> = {};
		for (const id of polled) target[id] = shares[id] ?? 0;
		target[others.id] = shares[others.id] ?? Math.max(0, 100 - pollTotal);

		const inRegion = constituencies.filter((c) => c.region === region);
		const merged = new Map<string, Record<string, number>>();
		const regionVotes: Record<string, number> = {};
		let regionTotal = 0;
		for (const constituency of inRegion) {
			const votes = baseline.constituencies[constituency.id]?.votes;
			if (!votes) throw new Error(`no 2024 baseline for constituency "${constituency.id}"`);
			const local: Record<string, number> = {};
			for (const [id, value] of Object.entries(votes)) {
				const key = polledSet.has(id) ? id : others.id;
				local[key] = (local[key] ?? 0) + value;
			}
			merged.set(constituency.id, local);
			for (const [id, value] of Object.entries(local)) {
				regionVotes[id] = (regionVotes[id] ?? 0) + value;
				regionTotal += value;
			}
		}

		for (const constituency of inRegion) {
			const local = merged.get(constituency.id) ?? {};
			const localTotal = Object.values(local).reduce((sum, value) => sum + value, 0);
			const raw: Record<string, number> = {};
			for (const [id, wanted] of Object.entries(target)) {
				const base = regionTotal > 0 ? ((regionVotes[id] ?? 0) / regionTotal) * 100 : 0;
				const here = localTotal > 0 ? ((local[id] ?? 0) / localTotal) * 100 : 0;
				raw[id] = base > 0 ? here * (wanted / base) : wanted;
			}
			const rawTotal = Object.values(raw).reduce((sum, value) => sum + value, 0);
			if (!(rawTotal > 0)) throw new Error(`no votes projected in "${constituency.id}"`);
			const projected: Record<string, number> = {};
			for (const [id, value] of Object.entries(raw)) projected[id] = (value / rawTotal) * 100;

			const allocation = dhondt(projected, constituency.seats, {
				threshold: THRESHOLD,
				total: 100,
				exclude: [others.id]
			});
			for (const [id, won] of Object.entries(allocation)) {
				if (won === 0) continue;
				const party = partyById.get(id);
				if (!party) throw new Error(`unknown party "${id}" in poll`);
				addSeats(seats, id, REGION_GROUP[region] ?? party.brusselsGroup, won);
			}
			results.push({
				id: constituency.id,
				region,
				seats: constituency.seats,
				shares: projected,
				allocation
			});
		}
	}
	return { seats, constituencies: results };
}
