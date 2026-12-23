import { OTHERS } from './constants';

/** Electoral threshold: a list needs 5 % of a constituency's votes to win seats there. */
const THRESHOLD = 0.05;

/**
 * Allocates the seats of one constituency with the D'Hondt method and the 5 % threshold. Returns
 * the lists that win seats. `votes` can be counts or percentages. "Others" counts toward the
 * threshold but cannot win seats.
 *
 * Ties go to the list with more votes, then to the first id: this project's own convention, so
 * that the result is always the same.
 */
export function dhondt(votes: Record<string, number>, seats: number): Record<string, number> {
	const total = Object.values(votes).reduce((sum, count) => sum + count, 0);
	const quotients = Object.entries(votes)
		// The margin keeps rounding noise from excluding a list with exactly 5 %.
		.filter(([id, count]) => id !== OTHERS && count / total > THRESHOLD - 1e-9)
		.flatMap(([id, count]) =>
			Array.from({ length: seats }, (_, i) => ({ id, count, quotient: count / (i + 1) }))
		)
		.sort((a, b) => b.quotient - a.quotient || b.count - a.count || (a.id < b.id ? -1 : 1));

	const won: Record<string, number> = {};
	for (const { id } of quotients.slice(0, seats)) won[id] = (won[id] ?? 0) + 1;
	return won;
}
