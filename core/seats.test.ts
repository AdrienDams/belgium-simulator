import { describe, expect, it } from 'vitest';
import { applySeatChanges, setPartySeats, summarizeCoalition, unallocatedSeats } from './seats';

describe('seat editing', () => {
	const full = { a: { nl: 100, fr: 0 }, b: { nl: 0, fr: 50 } };

	it('only gives out unallocated seats', () => {
		expect(setPartySeats(full, 'a', 'nl', 120)).toEqual(full);
		const lowered = setPartySeats(full, 'a', 'nl', 90);
		expect(unallocatedSeats(lowered)).toBe(10);
		expect(setPartySeats(lowered, 'b', 'fr', 75).b).toEqual({ nl: 0, fr: 60 });
	});

	it('turns invalid input into a possible seat count', () => {
		expect(setPartySeats(full, 'a', 'nl', -5).a!.nl).toBe(0);
		expect(setPartySeats(full, 'a', 'nl', NaN).a!.nl).toBe(0);
		expect(setPartySeats(full, 'a', 'nl', 52.6).a!.nl).toBe(53);
	});

	it('applies the decreases of a shared link before the increases', () => {
		const changes = { b: { nl: 0, fr: 70 }, a: { nl: 80, fr: 0 } };
		expect(applySeatChanges(full, changes)).toEqual(changes);
		expect(applySeatChanges(full, { b: { nl: 0, fr: 99 } })).toEqual(full);
	});
});

describe('summarizeCoalition', () => {
	const seats = {
		a: { nl: 40, fr: 0 },
		b: { nl: 0, fr: 30 },
		c: { nl: 47, fr: 0 },
		d: { nl: 0, fr: 23 }
	};

	it('counts seats against 76 and in each language group', () => {
		expect(summarizeCoalition(seats, ['a', 'b', 'd'])).toEqual({
			seats: 93,
			others: 47,
			unallocated: 10,
			hasMajority: true,
			missing: 0,
			groups: {
				nl: { seats: 40, size: 87, needed: 44, hasMajority: false },
				fr: { seats: 53, size: 53, needed: 27, hasMajority: true }
			},
			weakGroup: 'nl'
		});
	});

	it('names a weak language group only once the coalition has 76 seats', () => {
		expect(summarizeCoalition(seats, ['a', 'c']).weakGroup).toBe('fr');
		expect(summarizeCoalition(seats, ['a', 'c', 'b']).weakGroup).toBeUndefined();
		expect(summarizeCoalition(seats, ['a'])).toMatchObject({ missing: 36, weakGroup: undefined });
	});
});
