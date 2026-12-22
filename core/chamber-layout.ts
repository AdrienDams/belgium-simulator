import { CHAMBER_SEATS } from './constants';

export interface ChamberSeat {
	x: number;
	y: number;
	/** 0 is the row closest to the President. */
	row: number;
}

export interface ChamberLayout {
	/** Seats ordered from left to right as seen from the President's chair. */
	seats: ChamberSeat[];
	seatRadius: number;
	viewBox: { x: number; y: number; width: number; height: number };
	/** The President's desk, at the open end of the horseshoe. */
	desk: { x: number; y: number; width: number; height: number };
	/** Radius of the floor inside the innermost row. */
	floorRadius: number;
}

/**
 * Splits `total` across `weights` with the largest-remainder method. Ties go to the indices that
 * come first in `tieOrder` (default: index order), so the result is deterministic.
 */
export function distribute(
	total: number,
	weights: readonly number[],
	tieOrder?: readonly number[]
): number[] {
	const sum = weights.reduce((a, b) => a + b, 0);
	const exact = weights.map((w) => (sum > 0 ? (w / sum) * total : 0));
	const result = exact.map(Math.floor);
	let left = total - result.reduce((a, b) => a + b, 0);
	const order = tieOrder ?? weights.map((_, i) => i);
	const rank = (i: number) => order.indexOf(i);
	const byRemainder = weights
		.map((_, i) => i)
		.sort((a, b) => exact[b]! - result[b]! - (exact[a]! - result[a]!) || rank(a) - rank(b));
	for (const i of byRemainder) {
		if (left <= 0) break;
		result[i]! += 1;
		left -= 1;
	}
	return result;
}

/** Seats at the straight end of each row, per side, from the innermost row outwards. */
const LEG_SEATS = [1, 1, 2, 2, 3, 3];
const INNER_RADIUS = 30;
const ROW_SPACING = 8.2;
const SEAT_RADIUS = 2.9;
const AISLE_WIDTH = 6;
const LEG_PITCH = 7.2;

/**
 * Geometry of a horseshoe-shaped chamber modelled on the plenary hall of the Belgian Chamber:
 * six concentric rows, three radial aisles splitting the benches into four wedges, short straight
 * benches at both ends, and the President's desk at the open end. The coordinates are this
 * project's own; they follow the hall's shape, not its exact seating plan.
 */
export function chamberLayout(): ChamberLayout {
	const radii = LEG_SEATS.map((_, row) => INNER_RADIUS + row * ROW_SPACING);
	const legSeats = 2 * LEG_SEATS.reduce((a, b) => a + b, 0);
	const arcSeats = distribute(
		CHAMBER_SEATS - legSeats,
		radii.map((r) => Math.PI * r - 3 * AISLE_WIDTH)
	);

	const placed: Array<ChamberSeat & { angle: number }> = [];
	radii.forEach((r, row) => {
		const aisleAngle = AISLE_WIDTH / r;
		const wedgeAngle = (Math.PI - 3 * aisleAngle) / 4;
		const perWedge = distribute(arcSeats[row] ?? 0, [1, 1, 1, 1], [1, 2, 0, 3]);
		perWedge.forEach((count, wedge) => {
			const start = Math.PI - wedge * (wedgeAngle + aisleAngle);
			for (let k = 0; k < count; k++) {
				const angle = start - ((k + 0.5) * wedgeAngle) / count;
				placed.push({ x: r * Math.cos(angle), y: -r * Math.sin(angle), row, angle });
			}
		});
		for (let k = 0; k < (LEG_SEATS[row] ?? 0); k++) {
			const y = LEG_PITCH * (k + 0.5);
			const below = Math.atan2(y, r);
			placed.push({ x: -r, y, row, angle: Math.PI + below });
			placed.push({ x: r, y, row, angle: -below });
		}
	});
	placed.sort((a, b) => b.angle - a.angle || a.row - b.row);

	const outer = (radii[radii.length - 1] ?? INNER_RADIUS) + SEAT_RADIUS + 2;
	const legBottom = Math.max(...LEG_SEATS.map((n) => LEG_PITCH * n)) + SEAT_RADIUS;
	const desk = { x: -9, y: 7, width: 18, height: 5.5 };
	const bottom = Math.max(legBottom, desk.y + desk.height) + 2;
	return {
		seats: placed.map(({ x, y, row }) => ({ x, y, row })),
		seatRadius: SEAT_RADIUS,
		viewBox: { x: -outer, y: -outer, width: 2 * outer, height: outer + bottom },
		desk,
		floorRadius: INNER_RADIUS - SEAT_RADIUS - 2
	};
}

/**
 * How far from a seat's centre a pointer still points at that seat. No point between the benches
 * is more than 7.7 from a seat (the widest gaps are the aisles of the inner rows), so the pointer
 * never falls between two seats. The seat total in the middle of the floor is 22 away, out of reach.
 */
export const SEAT_REACH = 8;

/** Index of the seat closest to (x, y), or -1 when no seat is within `reach`. */
export function nearestSeat(
	seats: readonly ChamberSeat[],
	x: number,
	y: number,
	reach = SEAT_REACH
): number {
	let nearest = -1;
	let best = reach * reach;
	seats.forEach((seat, i) => {
		const distance = (seat.x - x) ** 2 + (seat.y - y) ** 2;
		if (distance <= best) {
			best = distance;
			nearest = i;
		}
	});
	return nearest;
}

/**
 * Gives each seat (in left-to-right order) to a party, filling parties in the order given.
 * Seats left over are `null` (unallocated).
 */
export function assignSeats(
	seatCount: number,
	blocks: ReadonlyArray<{ id: string; seats: number }>
): Array<string | null> {
	const result: Array<string | null> = [];
	for (const block of blocks) {
		for (let i = 0; i < block.seats && result.length < seatCount; i++) result.push(block.id);
	}
	while (result.length < seatCount) result.push(null);
	return result;
}
