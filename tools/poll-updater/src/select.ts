import { REGIONS, type Region } from '../../../core/constants';
import type { Baseline, Constituency } from '../../../core/schema';
import { requiredParties } from '../../../core/validate-poll';
import type { PollingPage, ProjectionRow, RegionRow } from './polls';

export interface Candidate {
	key: string;
	pollster: string;
	clients: string[];
	fieldwork: { start: string; end: string };
	rows: Record<Region, RegionRow>;
}

export interface Rejected {
	key: string;
	reasons: string[];
}

export function slug(text: string): string {
	return text
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

function keyOf(row: { pollster: string; fieldwork: { start: string; end: string } }): string {
	return `${slug(row.pollster)}|${row.fieldwork.start}|${row.fieldwork.end}`;
}

/**
 * Groups regional rows into national polls (same pollster and fieldwork dates) and returns them
 * newest first, together with the reasons older or incomplete ones were set aside.
 */
function groupPolls(page: PollingPage): { candidates: Candidate[]; rejected: Rejected[] } {
	const groups = new Map<string, Partial<Record<Region, RegionRow>>>();
	for (const region of REGIONS) {
		for (const row of page.regions[region]) {
			const key = keyOf(row);
			const group = groups.get(key) ?? {};
			if (group[region]) continue; // keep the first (topmost) row if duplicated
			group[region] = row;
			groups.set(key, group);
		}
	}
	const candidates: Candidate[] = [];
	const rejected: Rejected[] = [];
	for (const [key, group] of groups) {
		const missing = REGIONS.filter((r) => !group[r]);
		if (missing.length > 0) {
			rejected.push({ key, reasons: missing.map((r) => `no ${r} row`) });
			continue;
		}
		const first = group.flanders ?? group.wallonia ?? group.brussels;
		if (!first) continue;
		candidates.push({
			key,
			pollster: first.pollster,
			clients: first.clients,
			fieldwork: first.fieldwork,
			rows: group as Record<Region, RegionRow>
		});
	}
	candidates.sort(
		(a, b) =>
			b.fieldwork.end.localeCompare(a.fieldwork.end) ||
			b.fieldwork.start.localeCompare(a.fieldwork.start) ||
			a.key.localeCompare(b.key)
	);
	return { candidates, rejected };
}

/** Reasons a candidate is incomplete: a region lacks a party that won a seat there in 2024. */
function incompleteness(
	candidate: Candidate,
	constituencies: readonly Constituency[],
	baseline: Baseline
): string[] {
	const reasons: string[] = [];
	for (const region of REGIONS) {
		for (const id of requiredParties(region, constituencies, baseline)) {
			if (candidate.rows[region].shares[id] === undefined)
				reasons.push(`${region}: no figure for ${id}`);
		}
	}
	return reasons;
}

export interface Selection {
	poll: Candidate;
	projection: ProjectionRow | null;
	/** Newer polls that were skipped, with the reasons. */
	skipped: Rejected[];
}

/** Picks the most recent complete poll and the seat projection from the same pollster and fieldwork. */
export function selectLatestComplete(
	page: PollingPage,
	constituencies: readonly Constituency[],
	baseline: Baseline
): Selection {
	const { candidates, rejected } = groupPolls(page);
	const skipped: Rejected[] = [];
	for (const candidate of candidates) {
		const reasons = incompleteness(candidate, constituencies, baseline);
		if (reasons.length > 0) {
			skipped.push({ key: candidate.key, reasons });
			continue;
		}
		const projection = page.projections.find((p) => keyOf(p) === candidate.key) ?? null;
		const newest = candidate.fieldwork.end;
		return {
			poll: candidate,
			projection,
			skipped: [...skipped, ...rejected.filter((r) => (r.key.split('|')[2] ?? '') > newest)]
		};
	}
	throw new Error(
		`no complete poll found. Skipped:\n${[...skipped, ...rejected].map((s) => `- ${s.key}: ${s.reasons.join('; ')}`).join('\n')}`
	);
}
