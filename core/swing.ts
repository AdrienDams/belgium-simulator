import { OTHERS, REGIONS } from './constants';
import { constituencies, parties } from './data';
import { dhondt } from './dhondt';
import type { Poll } from './schema';
import { partySeats, type SeatMap } from './seats';

type Shares = Record<string, number>;

const sum = (values: Shares) => Object.values(values).reduce((a, b) => a + b, 0);

/** Adds up results and turns them into percentages. Parties not in `polled` count as "others". */
function toShares(results: Shares[], polled: Shares): Shares {
	const votes: Shares = {};
	for (const [id, count] of results.flatMap(Object.entries)) {
		const key = id in polled ? id : OTHERS;
		votes[key] = (votes[key] ?? 0) + count;
	}
	const total = sum(votes);
	return Object.fromEntries(
		Object.entries(votes).map(([id, count]) => [id, (count / total) * 100])
	);
}

/**
 * Converts regional poll shares into Chamber seats with a proportional swing: each party's 2024
 * share in a constituency is multiplied by (poll share / 2024 share) in its region, then the seats
 * are allocated with D'Hondt. See "How seats are calculated" in the README.
 */
export function proportionalSwing(poll: Poll['shares']): SeatMap {
	const seats: SeatMap = Object.fromEntries(parties.map((p) => [p.id, { nl: 0, fr: 0 }]));

	for (const region of REGIONS) {
		const polled: Shares = { ...poll[region] };
		polled[OTHERS] ??= Math.max(0, 100 - sum(polled));

		const local = constituencies.filter((c) => c.region === region);
		const regional2024 = toShares(
			local.map((c) => c.votes),
			polled
		);
		for (const constituency of local) {
			const local2024 = toShares([constituency.votes], polled);
			const projected: Shares = {};
			for (const [id, share] of Object.entries(polled)) {
				const before = regional2024[id];
				// A party with no 2024 result in the region gets its poll share everywhere.
				projected[id] = before ? (local2024[id] ?? 0) * (share / before) : share;
			}
			for (const [id, won] of Object.entries(dhondt(projected, sum(constituency.seats)))) {
				const party = parties.find((p) => p.id === id);
				if (!party) throw new Error(`unknown party "${id}" in the poll`);
				const group = { flanders: 'nl', wallonia: 'fr', brussels: party.brusselsGroup } as const;
				seats[id]![group[region]] += won;
			}
		}
	}
	return seats;
}

/**
 * Splits a pollster's national projection by language group. Parties with members in both groups
 * are split in the same proportion as in `calculated`, or all go to their Brussels group if they
 * have no seats there.
 */
export function splitProjection(projection: Shares, calculated: SeatMap): SeatMap {
	return Object.fromEntries(
		parties.map(({ id, groups, brusselsGroup }) => {
			const total = projection[id] ?? 0;
			const reference = partySeats(calculated, id);
			const nlShare =
				groups.length > 1 && reference > 0
					? calculated[id]!.nl / reference
					: Number(brusselsGroup === 'nl');
			const nl = Math.round(total * nlShare);
			return [id, { nl, fr: total - nl }];
		})
	);
}
