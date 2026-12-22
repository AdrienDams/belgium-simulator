import { describe, expect, it } from 'vitest';
import { assignSeats, chamberLayout, distribute, nearestSeat, SEAT_REACH } from './chamber-layout';

describe('distribute', () => {
	it('sums to the total and is deterministic', () => {
		expect(distribute(10, [1, 1, 1])).toEqual([4, 3, 3]);
		expect(distribute(10, [1, 1, 1], [2, 1, 0])).toEqual([3, 3, 4]);
		expect(distribute(7, [3, 1]).reduce((a, b) => a + b)).toBe(7);
	});
});

describe('chamberLayout', () => {
	const layout = chamberLayout();

	it('has exactly 150 seats in six rows', () => {
		expect(layout.seats).toHaveLength(150);
		expect(new Set(layout.seats.map((s) => s.row))).toEqual(new Set([0, 1, 2, 3, 4, 5]));
	});

	it('never overlaps two seats', () => {
		const min = 2 * layout.seatRadius;
		for (let i = 0; i < layout.seats.length; i++) {
			for (let j = i + 1; j < layout.seats.length; j++) {
				const a = layout.seats[i]!;
				const b = layout.seats[j]!;
				expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(min);
			}
		}
	});

	it('orders seats from left to right', () => {
		const first = layout.seats[0]!;
		const last = layout.seats[layout.seats.length - 1]!;
		expect(first.x).toBeLessThan(0);
		expect(last.x).toBeGreaterThan(0);
	});

	it('fits every seat inside the view box', () => {
		const { x, y, width, height } = layout.viewBox;
		for (const seat of layout.seats) {
			expect(seat.x - layout.seatRadius).toBeGreaterThanOrEqual(x);
			expect(seat.x + layout.seatRadius).toBeLessThanOrEqual(x + width);
			expect(seat.y - layout.seatRadius).toBeGreaterThanOrEqual(y);
			expect(seat.y + layout.seatRadius).toBeLessThanOrEqual(y + height);
		}
	});
});

describe('assignSeats', () => {
	it('fills parties in order and leaves the rest unallocated', () => {
		expect(
			assignSeats(5, [
				{ id: 'a', seats: 2 },
				{ id: 'b', seats: 1 }
			])
		).toEqual(['a', 'a', 'b', null, null]);
		expect(assignSeats(2, [{ id: 'a', seats: 5 }])).toEqual(['a', 'a']);
	});
});

describe('nearestSeat', () => {
	const { seats } = chamberLayout();

	it('finds the seat under the pointer', () => {
		seats.forEach((seat, i) => expect(nearestSeat(seats, seat.x, seat.y)).toBe(i));
	});

	it('never leaves the pointer between two seats of the curved benches', () => {
		const inner = Math.min(...seats.map((s) => Math.hypot(s.x, s.y)));
		const outer = Math.max(...seats.map((s) => Math.hypot(s.x, s.y)));
		for (let r = inner; r <= outer; r += 0.5) {
			for (let angle = 0; angle <= Math.PI; angle += 0.005) {
				expect(nearestSeat(seats, r * Math.cos(angle), -r * Math.sin(angle))).not.toBe(-1);
			}
		}
	});

	it('ignores the middle of the floor, where the seat total is', () => {
		expect(nearestSeat(seats, 0, -8)).toBe(-1);
		expect(nearestSeat(seats, 0, -8, 3 * SEAT_REACH)).not.toBe(-1);
	});
});
