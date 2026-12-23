import { CHAMBER_SEATS, LANGUAGE_GROUPS, MAJORITY, type LanguageGroup } from './constants';

/** Seats per party, split by language group. Never changed in place. */
export type SeatMap = Record<string, Record<LanguageGroup, number>>;

/** Seats per language group, for the given parties or for all of them. */
export function groupTotals(map: SeatMap, ids: readonly string[] = Object.keys(map)) {
	const total = { nl: 0, fr: 0 };
	for (const id of ids) {
		total.nl += map[id]?.nl ?? 0;
		total.fr += map[id]?.fr ?? 0;
	}
	return total;
}

export function partySeats(map: SeatMap, id: string): number {
	return (map[id]?.nl ?? 0) + (map[id]?.fr ?? 0);
}

/** Seats not given to any party. Edits can only move seats between parties and this pool. */
export function unallocatedSeats(map: SeatMap): number {
	const { nl, fr } = groupTotals(map);
	return CHAMBER_SEATS - nl - fr;
}

/** The parties whose seats differ between two maps. */
export function changedParties(map: SeatMap, base: SeatMap): string[] {
	return Object.keys(map).filter(
		(id) => map[id]?.nl !== base[id]?.nl || map[id]?.fr !== base[id]?.fr
	);
}

/** Largest seat count a party can have in `group` without exceeding 150 in total. */
export function maxSeats(map: SeatMap, id: string, group: LanguageGroup): number {
	return (map[id]?.[group] ?? 0) + unallocatedSeats(map);
}

/** Returns a copy of `map` with one seat count changed, limited to what is possible. */
export function setPartySeats(
	map: SeatMap,
	id: string,
	group: LanguageGroup,
	value: number
): SeatMap {
	// `|| 0`: an emptied number field gives NaN.
	const seats = Math.min(Math.max(0, Math.round(value) || 0), maxSeats(map, id, group));
	return { ...map, [id]: { ...(map[id] ?? { nl: 0, fr: 0 }), [group]: seats } };
}

/** Applies the seat counts of a shared link. Decreases go first, to free seats for the increases. */
export function applySeatChanges(base: SeatMap, changes: SeatMap): SeatMap {
	return Object.entries(changes)
		.flatMap(([id, seats]) =>
			LANGUAGE_GROUPS.map((group) => ({
				id,
				group,
				value: seats[group],
				difference: seats[group] - (base[id]?.[group] ?? 0)
			}))
		)
		.sort((a, b) => a.difference - b.difference)
		.reduce((map, { id, group, value }) => setPartySeats(map, id, group, value), base);
}

/** How a coalition does in the Chamber and in each language group. */
export function summarizeCoalition(map: SeatMap, coalition: readonly string[]) {
	const own = groupTotals(map, coalition);
	const sizes = groupTotals(map);
	const status = (group: LanguageGroup) => {
		const needed = Math.floor(sizes[group] / 2) + 1;
		return { seats: own[group], size: sizes[group], needed, hasMajority: own[group] >= needed };
	};
	const groups = { nl: status('nl'), fr: status('fr') };
	const seats = own.nl + own.fr;
	const hasMajority = seats >= MAJORITY;
	return {
		seats,
		/** Seats of the parties outside the coalition. */
		others: sizes.nl + sizes.fr - seats,
		unallocated: unallocatedSeats(map),
		hasMajority,
		missing: Math.max(0, MAJORITY - seats),
		groups,
		/**
		 * The language group in which a coalition with a majority of the Chamber lacks one, if any.
		 * It cannot be both: half of each group is at most 75 seats.
		 */
		weakGroup: hasMajority ? LANGUAGE_GROUPS.find((group) => !groups[group].hasMajority) : undefined
	};
}

export type CoalitionSummary = ReturnType<typeof summarizeCoalition>;
