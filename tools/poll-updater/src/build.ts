import { REGIONS } from '../../../core/constants';
import type { Party, Poll, Source } from '../../../core/schema';
import type { ProjectionRow } from './polls';
import { slug, type Candidate } from './select';

export interface PageMeta {
	title: string;
	revisionId: number;
	retrievedAt: string;
}

function earliest(sources: readonly Source[]): string | undefined {
	return sources
		.map((s) => s.date)
		.filter((d): d is string => Boolean(d))
		.sort()[0];
}

function dedupe(sources: readonly Source[]): Source[] {
	const seen = new Set<string>();
	return sources.filter((s) => (seen.has(s.url) ? false : (seen.add(s.url), true)));
}

/** Assembles the JSON committed to data/poll.json. */
export function buildPoll(
	candidate: Candidate,
	projection: ProjectionRow | null,
	parties: readonly Party[],
	meta: PageMeta
): Poll {
	const all = dedupe(REGIONS.flatMap((r) => candidate.rows[r].sources));
	const published = earliest(all);
	const regions = {} as Poll['regions'];
	for (const region of REGIONS) {
		const row = candidate.rows[region];
		regions[region] = { sampleSize: row.sampleSize, shares: row.shares, sources: row.sources };
	}
	let projectionData: Poll['projection'] = null;
	if (projection) {
		const seats: Record<string, number> = {};
		for (const party of parties) seats[party.id] = projection.seats[party.id] ?? 0;
		const date = earliest(projection.sources);
		projectionData = {
			seats,
			published: date
				? { date, basis: 'article' }
				: { date: candidate.fieldwork.end, basis: 'fieldwork-end' },
			sources: projection.sources
		};
	}
	const page = meta.title.replace(/ /g, '_');
	return {
		schemaVersion: 1,
		id: `${slug(candidate.pollster)}-${candidate.fieldwork.end}`,
		pollster: candidate.pollster,
		clients: candidate.clients,
		fieldwork: candidate.fieldwork,
		published: published
			? { date: published, basis: 'article' }
			: { date: candidate.fieldwork.end, basis: 'fieldwork-end' },
		regions,
		projection: projectionData,
		wikipedia: {
			title: meta.title,
			revisionId: meta.revisionId,
			url: `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(page)}&oldid=${meta.revisionId}`
		},
		retrievedAt: meta.retrievedAt
	};
}
