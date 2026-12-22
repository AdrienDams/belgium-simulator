import { describe, expect, it } from 'vitest';
import { THRESHOLD } from './constants';
import { dhondt } from './dhondt';
import { baseline, constituencies } from './test-fixtures';

describe('dhondt', () => {
	it('allocates the textbook example', () => {
		// 8 seats: A 100 000, B 80 000, C 30 000, D 20 000 -> 4, 3, 1, 0
		expect(dhondt({ A: 100_000, B: 80_000, C: 30_000, D: 20_000 }, 8)).toEqual({
			A: 4,
			B: 3,
			C: 1,
			D: 0
		});
	});

	it('applies the threshold against the given total', () => {
		const votes = { A: 60, B: 36, C: 4 };
		expect(dhondt(votes, 10, { threshold: 0.05 }).C).toBe(0);
		expect(dhondt(votes, 10).C).toBe(0);
		expect(dhondt({ A: 50, B: 46, C: 4 }, 100, { threshold: 0 }).C).toBeGreaterThan(0);
	});

	it('never gives seats to excluded lists, but counts them in the total', () => {
		const result = dhondt({ A: 40, B: 4.8, others: 55.2 }, 5, {
			threshold: 0.05,
			exclude: ['others']
		});
		expect(result).toEqual({ A: 5, B: 0, others: 0 });
	});

	it('breaks ties by votes, then by id', () => {
		expect(dhondt({ b: 10, a: 10 }, 1)).toEqual({ a: 1, b: 0 });
		// Quotients 20/2 and 10/1 tie at 10: the list with more votes (X) wins.
		expect(dhondt({ X: 20, Y: 10 }, 2)).toEqual({ X: 2, Y: 0 });
	});

	it('handles zero seats and rejects invalid input', () => {
		expect(dhondt({ A: 1 }, 0)).toEqual({ A: 0 });
		expect(() => dhondt({ A: -1 }, 1)).toThrow(RangeError);
		expect(() => dhondt({ A: 1 }, 1.5)).toThrow(RangeError);
		expect(() => dhondt({ A: 1, B: 1 }, 2, { exclude: ['A', 'B'] })).toThrow();
	});

	it.each(constituencies.map((c) => [c.id, c.seats] as const))(
		'reproduces the official 2024 result in %s',
		(id, seats) => {
			const result = baseline.constituencies[id];
			expect(result).toBeDefined();
			const allocation = dhondt(result!.votes, seats, {
				threshold: THRESHOLD,
				exclude: ['others']
			});
			const won = Object.fromEntries(Object.entries(allocation).filter(([, s]) => s > 0));
			expect(won).toEqual(result!.seats);
		}
	);
});
