import type { Party } from '#core/schema.ts';

/** Fixed lookups over the party list, built once. */
export interface PartyIndex {
	ids: ReadonlySet<string>;
	/** Returns the known ids among `ids`, without duplicates, in chamber order (left to right). */
	sort(ids: Iterable<string>): string[];
}

export function indexParties(parties: readonly Party[]): PartyIndex {
	const order = new Map(parties.map((p) => [p.id, p.order]));
	return {
		ids: new Set(order.keys()),
		sort: (ids) =>
			[...new Set(ids)]
				.filter((id) => order.has(id))
				.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
	};
}
