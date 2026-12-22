import { describe, expect, it } from 'vitest';
import { applySeatOverrides, maxSeatsFor, setPartySeats, unallocatedSeats } from './seat-pool';
import { totalSeats, type SeatMap } from './seat-map';

const full: SeatMap = { a: { nl: 100, fr: 0 }, b: { nl: 0, fr: 50 } };

describe('seat pool', () => {
	it('cannot raise a party while all 150 seats are allocated', () => {
		expect(unallocatedSeats(full)).toBe(0);
		expect(setPartySeats(full, 'a', 'nl', 120).a).toEqual({ nl: 100, fr: 0 });
	});

	it('moves seats into and out of the pool', () => {
		const lowered = setPartySeats(full, 'a', 'nl', 90);
		expect(unallocatedSeats(lowered)).toBe(10);
		expect(maxSeatsFor(lowered, 'b', 'fr')).toBe(60);
		const raised = setPartySeats(lowered, 'b', 'fr', 75);
		expect(raised.b?.fr).toBe(60);
		expect(totalSeats(raised)).toBe(150);
	});

	it('clamps to zero and rounds, without mutating the input', () => {
		expect(setPartySeats(full, 'a', 'nl', -5).a?.nl).toBe(0);
		expect(setPartySeats(setPartySeats(full, 'a', 'nl', 10), 'b', 'fr', 52.6).b?.fr).toBe(53);
		expect(full.a?.nl).toBe(100);
	});

	it('applies decreases before increases', () => {
		const result = applySeatOverrides(full, { b: { nl: 0, fr: 70 }, a: { nl: 80, fr: 0 } });
		expect(result).toEqual({ a: { nl: 80, fr: 0 }, b: { nl: 0, fr: 70 } });
	});

	it('ignores unknown parties and clamps impossible overrides', () => {
		const result = applySeatOverrides(full, { x: { nl: 5, fr: 5 }, b: { nl: 0, fr: 99 } });
		expect(result).toEqual(full);
	});
});
