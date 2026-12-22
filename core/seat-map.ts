import { LANGUAGE_GROUPS, type LanguageGroup } from './constants';

export interface GroupSeats {
	nl: number;
	fr: number;
}

/** Seats per party, split by language group. */
export type SeatMap = Record<string, GroupSeats>;

export function emptySeatMap(partyIds: readonly string[]): SeatMap {
	const map: SeatMap = {};
	for (const id of partyIds) map[id] = { nl: 0, fr: 0 };
	return map;
}

export function cloneSeatMap(map: SeatMap): SeatMap {
	const copy: SeatMap = {};
	for (const [id, seats] of Object.entries(map)) copy[id] = { nl: seats.nl, fr: seats.fr };
	return copy;
}

export function partySeats(map: SeatMap, id: string): number {
	const seats = map[id];
	return seats ? seats.nl + seats.fr : 0;
}

export function totalSeats(map: SeatMap): number {
	let total = 0;
	for (const seats of Object.values(map)) total += seats.nl + seats.fr;
	return total;
}

export function groupTotals(map: SeatMap): GroupSeats {
	const totals: GroupSeats = { nl: 0, fr: 0 };
	for (const seats of Object.values(map)) {
		for (const group of LANGUAGE_GROUPS) totals[group] += seats[group];
	}
	return totals;
}

export function seatMapsEqual(a: SeatMap, b: SeatMap): boolean {
	const ids = new Set([...Object.keys(a), ...Object.keys(b)]);
	for (const id of ids) {
		const x = a[id] ?? { nl: 0, fr: 0 };
		const y = b[id] ?? { nl: 0, fr: 0 };
		if (x.nl !== y.nl || x.fr !== y.fr) return false;
	}
	return true;
}

export function addSeats(map: SeatMap, id: string, group: LanguageGroup, seats: number): void {
	const entry = (map[id] ??= { nl: 0, fr: 0 });
	entry[group] += seats;
}
