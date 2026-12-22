import { CHAMBER_SEATS, LANGUAGE_GROUPS, type LanguageGroup } from './constants';
import { cloneSeatMap, totalSeats, type GroupSeats, type SeatMap } from './seat-map';

/** Seats not given to any party. Editing can only move seats between parties and this pool. */
export function unallocatedSeats(map: SeatMap): number {
	return CHAMBER_SEATS - totalSeats(map);
}

/** Largest value a party's seat count in `group` can take without exceeding 150 in total. */
export function maxSeatsFor(map: SeatMap, partyId: string, group: LanguageGroup): number {
	const current = map[partyId]?.[group] ?? 0;
	return current + Math.max(0, unallocatedSeats(map));
}

/** Returns a copy of `map` with the seat count set, clamped to [0, maxSeatsFor]. */
export function setPartySeats(
	map: SeatMap,
	partyId: string,
	group: LanguageGroup,
	value: number
): SeatMap {
	const wanted = Number.isFinite(value) ? Math.round(value) : 0;
	const clamped = Math.min(Math.max(0, wanted), maxSeatsFor(map, partyId, group));
	const next = cloneSeatMap(map);
	const entry = (next[partyId] ??= { nl: 0, fr: 0 });
	entry[group] = clamped;
	return next;
}

/**
 * Applies seat overrides on top of `base`. All decreases are applied before any increase, so a
 * valid set of edits is never blocked by the order it was written in. Each value is clamped.
 */
export function applySeatOverrides(
	base: SeatMap,
	overrides: Readonly<Record<string, GroupSeats>>
): SeatMap {
	let map = cloneSeatMap(base);
	const steps: Array<{ id: string; group: LanguageGroup; value: number; delta: number }> = [];
	for (const [id, seats] of Object.entries(overrides)) {
		if (!map[id]) continue;
		for (const group of LANGUAGE_GROUPS) {
			const delta = seats[group] - (map[id]?.[group] ?? 0);
			if (delta !== 0) steps.push({ id, group, value: seats[group], delta });
		}
	}
	steps.sort((a, b) => a.delta - b.delta);
	for (const step of steps) map = setPartySeats(map, step.id, step.group, step.value);
	return map;
}
