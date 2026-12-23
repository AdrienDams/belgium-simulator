import { expect, it } from 'vitest';
import { nearestSeat, SEAT_RADIUS, SEATS } from './chamber-layout';

it('places 150 seats that do not overlap', () => {
	expect(SEATS).toHaveLength(150);
	SEATS.forEach((a, i) => {
		for (const b of SEATS.slice(i + 1)) {
			expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2 * SEAT_RADIUS);
		}
	});
});

it('finds the seat under the pointer, and none in the middle of the floor', () => {
	SEATS.forEach((seat, i) => expect(nearestSeat(seat.x, seat.y)).toBe(i));
	expect(nearestSeat(0, -8)).toBe(-1);
});

it('never leaves the pointer between two seats of the curved benches', () => {
	for (let radius = 30; radius <= 71; radius += 0.5) {
		for (let angle = 0; angle <= Math.PI; angle += 0.01) {
			expect(nearestSeat(radius * Math.cos(angle), -radius * Math.sin(angle))).not.toBe(-1);
		}
	}
});
