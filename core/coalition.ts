import { CHAMBER_SEATS, LANGUAGE_GROUPS, MAJORITY, type LanguageGroup } from './constants';
import type { Exclusion } from './schema';
import { groupTotals, totalSeats, type SeatMap } from './seat-map';

export interface GroupStatus {
	/** Coalition seats in this language group. */
	seats: number;
	/** Current size of the group (all parties). */
	size: number;
	/** Seats needed for a majority of the group. */
	needed: number;
	hasMajority: boolean;
}

export interface CoalitionSummary {
	seats: number;
	needed: number;
	hasMajority: boolean;
	/** Seats still needed to reach a majority (0 once reached). */
	missing: number;
	groups: Record<LanguageGroup, GroupStatus>;
	/**
	 * The language group in which a coalition with a majority of the Chamber lacks one, if any.
	 * It cannot be both: half of each group is at most 75 seats.
	 */
	weakGroup: LanguageGroup | null;
	/** Exclusions whose two parties are both in the coalition. */
	conflicts: Exclusion[];
	allocated: number;
	unallocated: number;
}

/** Smallest number of seats that is more than half of `size`. */
export function majorityOf(size: number): number {
	return Math.floor(size / 2) + 1;
}

export function summarizeCoalition(
	seatMap: SeatMap,
	coalition: readonly string[],
	exclusions: readonly Exclusion[] = []
): CoalitionSummary {
	const members = new Set(coalition);
	const sizes = groupTotals(seatMap);
	const own = { nl: 0, fr: 0 };
	for (const id of members) {
		const seats = seatMap[id];
		if (!seats) continue;
		own.nl += seats.nl;
		own.fr += seats.fr;
	}
	const groups = {} as Record<LanguageGroup, GroupStatus>;
	for (const group of LANGUAGE_GROUPS) {
		const needed = majorityOf(sizes[group]);
		groups[group] = {
			seats: own[group],
			size: sizes[group],
			needed,
			hasMajority: sizes[group] > 0 && own[group] >= needed
		};
	}
	const seats = own.nl + own.fr;
	const hasMajority = seats >= MAJORITY;
	const allocated = totalSeats(seatMap);
	return {
		seats,
		needed: MAJORITY,
		hasMajority,
		missing: Math.max(0, MAJORITY - seats),
		groups,
		weakGroup: (hasMajority && LANGUAGE_GROUPS.find((g) => !groups[g].hasMajority)) || null,
		conflicts: exclusions.filter((e) => members.has(e.parties[0]) && members.has(e.parties[1])),
		allocated,
		unallocated: CHAMBER_SEATS - allocated
	};
}
