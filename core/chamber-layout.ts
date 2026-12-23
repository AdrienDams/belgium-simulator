/**
 * Geometry of a horseshoe-shaped chamber modelled on the plenary hall of the Belgian Chamber: six
 * concentric rows, three aisles splitting the benches into four wedges, and short straight benches
 * at both ends. It follows the hall's shape, not its exact seating plan. The origin is the centre
 * of the rows, and y points down.
 */
export interface Seat {
	x: number;
	y: number;
}

/** Seats in each of the four wedges, from left to right, and in each straight end; inner row first. */
const ROWS = [
	{ wedges: [3, 3, 3, 2], end: 1 },
	{ wedges: [4, 4, 4, 3], end: 1 },
	{ wedges: [5, 5, 5, 4], end: 2 },
	{ wedges: [6, 6, 6, 5], end: 2 },
	{ wedges: [7, 7, 7, 6], end: 3 },
	{ wedges: [8, 8, 8, 7], end: 3 }
];
const INNER_RADIUS = 30;
const ROW_SPACING = 8.2;
const AISLE_WIDTH = 6;
/** Distance between two seats of a straight end. */
const END_SPACING = 7.2;

export const SEAT_RADIUS = 2.9;
/** The `viewBox` that fits the seats and the President's desk. */
export const VIEW_BOX = '-75.9 -75.9 151.8 102.4';

/** The 150 seats, from left to right as seen from the President's chair. */
export const SEATS: Seat[] = ROWS.flatMap(({ wedges, end }, row) => {
	const radius = INNER_RADIUS + row * ROW_SPACING;
	const aisle = AISLE_WIDTH / radius;
	const wedgeAngle = (Math.PI - 3 * aisle) / 4;
	const curved = wedges.flatMap((count, wedge) =>
		Array.from({ length: count }, (_, i) => {
			const angle = Math.PI - wedge * (wedgeAngle + aisle) - ((i + 0.5) * wedgeAngle) / count;
			return { x: radius * Math.cos(angle), y: -radius * Math.sin(angle), row, angle };
		})
	);
	const straight = Array.from({ length: end }, (_, i) => {
		const y = END_SPACING * (i + 0.5);
		const angle = Math.atan2(y, radius);
		return [
			{ x: -radius, y, row, angle: Math.PI + angle },
			{ x: radius, y, row, angle: -angle }
		];
	});
	return [...curved, ...straight.flat()];
})
	.sort((a, b) => b.angle - a.angle || a.row - b.row)
	.map(({ x, y }) => ({ x, y }));

/**
 * How far from a seat's centre a pointer still points at that seat. No point between the benches
 * is more than 7.7 from a seat, so the pointer never falls between two seats. The seat total in the
 * middle of the floor is 22 away, out of reach.
 */
const SEAT_REACH = 8;

/** Index of the seat closest to (x, y), or -1 when none is within reach. */
export function nearestSeat(x: number, y: number): number {
	let nearest = -1;
	let best = SEAT_REACH;
	SEATS.forEach((seat, i) => {
		const distance = Math.hypot(seat.x - x, seat.y - y);
		if (distance <= best) {
			best = distance;
			nearest = i;
		}
	});
	return nearest;
}
