import { REGIONS } from '../../../core/constants';
import type { Poll } from '../../../core/schema';
import { parsePoll, requiredParties } from '../../../core/validate-poll';
import { readTable, type Row } from './wikitext';

function slug(text: string): string {
	return text
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/** The same poll has one row per table: same pollster and same fieldwork. */
function pollKey({ pollster, fieldwork }: Row): string {
	return `${slug(pollster)} ${fieldwork.start} to ${fieldwork.end}`;
}

export interface Page {
	title: string;
	revisionId: number;
	wikitext: string;
}

/**
 * Finds the most recent complete poll of the page, and the pollster's own seat projection for it.
 * A poll is complete when it reports, in every region, each party that won a seat there in 2024.
 * `skipped` explains why newer polls were left out. Throws if the poll found is not valid.
 */
export function latestPoll(page: Page): { poll: Poll; skipped: string[] } {
	const tables = {
		flanders: readTable(page.wikitext, 'Flanders'),
		wallonia: readTable(page.wikitext, 'Wallonia'),
		brussels: readTable(page.wikitext, 'Brussels')
	};
	const projections = readTable(page.wikitext, 'Seat projections');
	const newestFirst = REGIONS.flatMap((region) => tables[region]).sort(
		(a, b) =>
			b.fieldwork.end.localeCompare(a.fieldwork.end) ||
			b.fieldwork.start.localeCompare(a.fieldwork.start)
	);

	const skipped = new Set<string>();
	for (const candidate of newestFirst) {
		const key = pollKey(candidate);
		const sameKey = (row: Row) => pollKey(row) === key;
		const [flanders, wallonia, brussels] = REGIONS.map((region) => tables[region].find(sameKey));

		const missing = Object.entries({ flanders, wallonia, brussels }).flatMap(([region, row]) =>
			requiredParties(region as keyof typeof tables)
				.filter((id) => row?.values[id] === undefined)
				.map((id) => `${region}: no figure for ${id}`)
		);
		if (!flanders || !wallonia || !brussels || missing.length > 0) {
			skipped.add(`${key}: ${missing.join('; ')}`);
			continue;
		}

		const projection = projections.find(sameKey);
		const { pollster, clients, fieldwork } = flanders;
		const published = [flanders, wallonia, brussels]
			.flatMap((row) => row.published ?? [])
			.sort()[0];
		const poll = parsePoll({
			id: `${slug(pollster)}-${fieldwork.end}`,
			pollster,
			clients,
			fieldwork,
			published: published ?? null,
			shares: {
				flanders: flanders.values,
				wallonia: wallonia.values,
				brussels: brussels.values
			},
			projection: projection
				? { published: projection.published ?? fieldwork.end, seats: projection.values }
				: null,
			wikipedia: `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(page.title.replaceAll(' ', '_'))}&oldid=${page.revisionId}`
		});
		return { poll, skipped: [...skipped] };
	}
	throw new Error(`no complete poll found:\n- ${[...skipped].join('\n- ')}`);
}

/** Whether `poll` differs from the current one, whatever the page revision. Throws if it is older. */
export function hasChanged(poll: Poll, current: Poll): boolean {
	if (poll.fieldwork.end < current.fieldwork.end) {
		throw new Error(
			`refusing to replace ${current.id} with the older poll ${poll.id}; check the Wikipedia page history`
		);
	}
	return (
		JSON.stringify({ ...poll, wikipedia: '' }) !== JSON.stringify({ ...current, wikipedia: '' })
	);
}
