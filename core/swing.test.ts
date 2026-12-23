import { describe, expect, it } from 'vitest';
import { REGIONS } from './constants';
import { constituencies } from './data';
import type { Poll } from './schema';
import { groupTotals, partySeats } from './seats';
import { proportionalSwing, splitProjection } from './swing';

/** A poll whose regional shares equal the 2024 results. */
function pollFrom2024(): Poll['shares'] {
	const shares: Poll['shares'] = { flanders: {}, wallonia: {}, brussels: {} };
	for (const region of REGIONS) {
		const votes = constituencies.filter((c) => c.region === region).map((c) => c.votes);
		const total = votes.flatMap(Object.values).reduce((a, b) => a + b, 0);
		for (const [id, count] of votes.flatMap(Object.entries)) {
			shares[region][id] = (shares[region][id] ?? 0) + (count / total) * 100;
		}
	}
	return shares;
}

describe('proportionalSwing', () => {
	it('gives back the 2024 seats when the poll equals the 2024 result', () => {
		const seats = proportionalSwing(pollFrom2024());
		const official: Record<string, number> = {};
		for (const [id, won] of constituencies.flatMap((c) => Object.entries(c.seats))) {
			official[id] = (official[id] ?? 0) + won;
		}
		for (const id of Object.keys(seats)) expect(partySeats(seats, id), id).toBe(official[id] ?? 0);
	});

	it('assigns language groups by region, and Brussels seats by party', () => {
		const seats = proportionalSwing(pollFrom2024());
		expect(groupTotals(seats)).toEqual({ nl: 87, fr: 63 });
		// 6 Flemish seats in the Dutch group; 6 Walloon and 3 Brussels seats in the French group.
		expect(seats['pvda-ptb']).toEqual({ nl: 6, fr: 9 });
	});

	it('moves seats toward a party that gains in the poll', () => {
		const poll = pollFrom2024();
		poll.flanders.vb! += 8;
		poll.flanders.nva! -= 8;
		const seats = proportionalSwing(poll);
		expect(partySeats(seats, 'vb')).toBeGreaterThan(20);
		expect(partySeats(seats, 'nva')).toBeLessThan(24);
	});

	it('allocates every seat when parties are missing or have no 2024 result', () => {
		const poll = pollFrom2024();
		delete poll.brussels.others;
		delete poll.brussels.nva;
		poll.brussels.vooruit = 9;
		const seats = proportionalSwing(poll);
		const { nl, fr } = groupTotals(seats);
		expect(nl + fr).toBe(150);
		expect(partySeats(seats, 'vooruit')).toBeGreaterThan(
			partySeats(proportionalSwing(pollFrom2024()), 'vooruit')
		);
	});
});

describe('splitProjection', () => {
	const projection = { nva: 22, mr: 13, 'pvda-ptb': 23 };

	it('splits bilingual parties like the calculation', () => {
		const seats = splitProjection(projection, { 'pvda-ptb': { nl: 8, fr: 12 } });
		expect(seats.nva).toEqual({ nl: 22, fr: 0 });
		expect(seats.mr).toEqual({ nl: 0, fr: 13 });
		expect(seats['pvda-ptb']).toEqual({ nl: 9, fr: 14 });
	});

	it('falls back to the Brussels group when the calculation gives no seats', () => {
		expect(splitProjection(projection, {})['pvda-ptb']).toEqual({ nl: 0, fr: 23 });
	});
});
