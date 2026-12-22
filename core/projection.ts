import type { Party } from './schema';
import { emptySeatMap, type SeatMap } from './seat-map';

/**
 * Turns a pollster's national seat projection into a seat map split by language group.
 *
 * Parties with members in a single group get all their seats there. Projections give one number
 * for bilingual parties (PVDA-PTB, others), so those seats are split in the same proportion as the
 * site's own calculation (`reference`). If the reference gives that party no seats at all, every
 * seat goes to its Brussels group.
 */
export function seatMapFromProjection(
	projection: Readonly<Record<string, number>>,
	parties: readonly Party[],
	reference: SeatMap
): SeatMap {
	const map = emptySeatMap(parties.map((p) => p.id));
	for (const party of parties) {
		const total = projection[party.id] ?? 0;
		const entry = map[party.id] ?? { nl: 0, fr: 0 };
		const [only] = party.groups;
		if (party.groups.length === 1 && only) {
			entry[only] = total;
		} else {
			const ref = reference[party.id] ?? { nl: 0, fr: 0 };
			const refTotal = ref.nl + ref.fr;
			const nlShare = refTotal > 0 ? ref.nl / refTotal : party.brusselsGroup === 'nl' ? 1 : 0;
			const nl = Math.round(total * nlShare);
			entry.nl = nl;
			entry.fr = total - nl;
		}
		map[party.id] = entry;
	}
	return map;
}
