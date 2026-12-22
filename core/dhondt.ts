export interface DhondtOptions {
	/** Minimum fraction of `total` a list needs to take part, e.g. 0.05 for 5 %. */
	threshold?: number;
	/** Denominator for the threshold. Defaults to the sum of all votes. */
	total?: number;
	/** Lists that can never win seats (such as an aggregate "others" bucket). They still count toward `total`. */
	exclude?: readonly string[];
}

/**
 * Allocates `seats` with the D'Hondt highest-averages method.
 *
 * Ties between equal quotients go to the list with more votes, then to the alphabetically first id.
 * That rule is this project's convention, chosen so the result is always deterministic.
 */
export function dhondt(
	votes: Readonly<Record<string, number>>,
	seats: number,
	options: DhondtOptions = {}
): Record<string, number> {
	if (!Number.isInteger(seats) || seats < 0) {
		throw new RangeError(`seats must be a non-negative integer, got ${seats}`);
	}
	const entries = Object.entries(votes);
	for (const [id, value] of entries) {
		if (!Number.isFinite(value) || value < 0) {
			throw new RangeError(`invalid vote count for "${id}": ${value}`);
		}
	}
	const total = options.total ?? entries.reduce((sum, [, value]) => sum + value, 0);
	const minimum = (options.threshold ?? 0) * total;
	const excluded = new Set(options.exclude ?? []);

	const result: Record<string, number> = {};
	const eligible: Array<[string, number]> = [];
	for (const [id, value] of entries) {
		result[id] = 0;
		if (!excluded.has(id) && value > 0 && value >= minimum) eligible.push([id, value]);
	}
	if (seats === 0) return result;
	if (eligible.length === 0) throw new Error('no list reaches the threshold');

	const quotients: Array<{ id: string; quotient: number; votes: number }> = [];
	for (const [id, value] of eligible) {
		for (let divisor = 1; divisor <= seats; divisor++) {
			quotients.push({ id, quotient: value / divisor, votes: value });
		}
	}
	quotients.sort(
		(a, b) =>
			b.quotient - a.quotient || b.votes - a.votes || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
	);
	for (const { id } of quotients.slice(0, seats)) {
		result[id] = (result[id] ?? 0) + 1;
	}
	return result;
}
