import { describe, expect, it } from 'vitest';
import { CHAMBER_SEATS } from './constants';
import type { Poll } from './schema';
import { groupTotals, partySeats, totalSeats } from './seat-map';
import { proportionalSwing } from './swing';
import { baseline, constituencies, parties, pollFrom2024 } from './test-fixtures';

const run = (poll: Poll) =>
	proportionalSwing({ parties, constituencies, baseline, regions: poll.regions });

describe('proportionalSwing', () => {
	it('gives back the 2024 seats when the poll equals the 2024 result', () => {
		const result = run(pollFrom2024());
		for (const constituency of result.constituencies) {
			const won = Object.fromEntries(
				Object.entries(constituency.allocation).filter(([, s]) => s > 0)
			);
			expect(won, constituency.id).toEqual(baseline.constituencies[constituency.id]?.seats);
		}
		expect(totalSeats(result.seats)).toBe(CHAMBER_SEATS);
		expect(partySeats(result.seats, 'nva')).toBe(24);
		expect(partySeats(result.seats, 'pvda-ptb')).toBe(15);
	});

	it('assigns language groups by region, and Brussels seats by party', () => {
		const result = run(pollFrom2024());
		// 87 Flemish seats plus no Dutch-speaking Brussels seats in 2024.
		expect(groupTotals(result.seats)).toEqual({ nl: 87, fr: 63 });
		// PVDA-PTB: 6 Flemish seats (Dutch group), 6 Walloon + 3 Brussels seats (French group).
		expect(result.seats['pvda-ptb']).toEqual({ nl: 6, fr: 9 });
	});

	it('moves seats toward a party that gains in the poll', () => {
		const poll = pollFrom2024();
		const flanders = poll.regions.flanders.shares;
		flanders.vb = (flanders.vb ?? 0) + 8;
		flanders.nva = (flanders.nva ?? 0) - 8;
		const result = run(poll);
		expect(partySeats(result.seats, 'vb')).toBeGreaterThan(20);
		expect(partySeats(result.seats, 'nva')).toBeLessThan(24);
		expect(totalSeats(result.seats)).toBe(CHAMBER_SEATS);
	});

	it('uses the remainder as "others" when the poll gives none, and merges unreported parties into it', () => {
		const poll = pollFrom2024();
		const brussels = poll.regions.brussels.shares;
		delete brussels.others;
		delete brussels.nva;
		delete brussels.vb;
		const result = run(poll);
		expect(totalSeats(result.seats)).toBe(CHAMBER_SEATS);
		const shares = result.constituencies.find((c) => c.id === 'brussels')?.shares ?? {};
		expect(shares.nva).toBeUndefined();
		expect(Object.values(shares).reduce((a, b) => a + b, 0)).toBeCloseTo(100, 9);
	});

	it('gives a party with no 2024 list in the region its poll share', () => {
		const poll = pollFrom2024();
		poll.regions.brussels.shares.vooruit = 9;
		const shares = run(poll).constituencies.find((c) => c.id === 'brussels')?.shares ?? {};
		const total = Object.values(poll.regions.brussels.shares).reduce((a, b) => a + b, 0);
		expect(shares.vooruit).toBeCloseTo((9 / total) * 100, 9);
	});
});
