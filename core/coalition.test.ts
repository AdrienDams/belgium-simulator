import { describe, expect, it } from 'vitest';
import { majorityOf, summarizeCoalition } from './coalition';
import type { Exclusion } from './schema';
import type { SeatMap } from './seat-map';

const seats: SeatMap = {
	a: { nl: 40, fr: 0 },
	b: { nl: 0, fr: 30 },
	c: { nl: 47, fr: 0 },
	d: { nl: 0, fr: 33 }
};

describe('majorityOf', () => {
	it('is more than half', () => {
		expect(majorityOf(150)).toBe(76);
		expect(majorityOf(87)).toBe(44);
		expect(majorityOf(63)).toBe(32);
		expect(majorityOf(0)).toBe(1);
	});
});

describe('summarizeCoalition', () => {
	it('counts seats against 76 and each language group', () => {
		const summary = summarizeCoalition(seats, ['a', 'b', 'd']);
		expect(summary.seats).toBe(103);
		expect(summary.hasMajority).toBe(true);
		expect(summary.missing).toBe(0);
		expect(summary.groups.nl).toEqual({ seats: 40, size: 87, needed: 44, hasMajority: false });
		expect(summary.groups.fr).toEqual({ seats: 63, size: 63, needed: 32, hasMajority: true });
	});

	it('names the language group in which a majority coalition falls short', () => {
		expect(summarizeCoalition(seats, ['a', 'b', 'd']).weakGroup).toBe('nl');
		expect(summarizeCoalition(seats, ['a', 'c']).weakGroup).toBe('fr');
		expect(summarizeCoalition(seats, ['a', 'c', 'd']).weakGroup).toBeNull();
		expect(summarizeCoalition(seats, ['a']).weakGroup).toBeNull();
	});

	it('reports missing seats and unallocated seats', () => {
		const partial: SeatMap = { ...seats, d: { nl: 0, fr: 23 } };
		const summary = summarizeCoalition(partial, ['a']);
		expect(summary.missing).toBe(36);
		expect(summary.unallocated).toBe(10);
		expect(summary.allocated).toBe(140);
	});

	it('flags exclusions only when both parties are in the coalition', () => {
		const exclusions: Exclusion[] = [{ parties: ['a', 'c'], kind: 'cordon-sanitaire' }];
		expect(summarizeCoalition(seats, ['a', 'b'], exclusions).conflicts).toEqual([]);
		expect(summarizeCoalition(seats, ['a', 'c'], exclusions).conflicts).toEqual(exclusions);
	});
});
