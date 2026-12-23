import { describe, expect, it } from 'vitest';
import { constituencies } from './data';
import { dhondt } from './dhondt';

describe('dhondt', () => {
	it('allocates the textbook example', () => {
		expect(dhondt({ A: 100_000, B: 80_000, C: 30_000, D: 20_000 }, 8)).toEqual({
			A: 4,
			B: 3,
			C: 1
		});
	});

	it('applies the 5 % threshold', () => {
		expect(dhondt({ A: 50, B: 45, C: 5 }, 100).C).toBe(5);
		expect(dhondt({ A: 50, B: 45.1, C: 4.9 }, 100).C).toBeUndefined();
	});

	it('counts "others" toward the threshold, but gives them no seats', () => {
		expect(dhondt({ A: 40, B: 4.8, others: 55.2 }, 5)).toEqual({ A: 5 });
	});

	it('breaks ties by votes, then by id', () => {
		expect(dhondt({ b: 10, a: 10 }, 1)).toEqual({ a: 1 });
		expect(dhondt({ X: 20, Y: 10 }, 2)).toEqual({ X: 2 });
	});

	it('reproduces the official 2024 result in all 11 constituencies', () => {
		expect(constituencies).toHaveLength(11);
		for (const { votes, seats } of constituencies) {
			const size = Object.values(seats).reduce((a, b) => a + b, 0);
			expect(dhondt(votes, size)).toEqual(seats);
		}
	});
});
