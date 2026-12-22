import { CHAMBER_SEATS, REGIONS, type Region } from './constants';
import type { Baseline, Constituency, Party, Poll } from './schema';

export interface PollContext {
	parties: readonly Party[];
	constituencies: readonly Constituency[];
	baseline: Baseline;
}

/** Rounding tolerance when checking that a region's shares do not exceed 100 %. */
const SHARE_SUM_TOLERANCE = 1.5;
/** A region's reported shares must cover at least this much of the vote to be usable. */
const MIN_REPORTED_SHARE = 60;

/**
 * Parties a regional poll must report for the poll to count as complete: those that won at least
 * one Chamber seat in that region in 2024.
 */
export function requiredParties(
	region: Region,
	constituencies: readonly Constituency[],
	baseline: Baseline
): string[] {
	const required = new Set<string>();
	for (const constituency of constituencies) {
		if (constituency.region !== region) continue;
		for (const [id, seats] of Object.entries(
			baseline.constituencies[constituency.id]?.seats ?? {}
		)) {
			if (seats > 0) required.add(id);
		}
	}
	return [...required].sort();
}

/** Semantic checks on top of the schema. Returns human-readable problems; empty means valid. */
export function pollIssues(poll: Poll, context: PollContext): string[] {
	const issues: string[] = [];
	const known = new Set(context.parties.map((p) => p.id));
	const othersId = context.parties.find((p) => p.isOthers)?.id;

	if (poll.fieldwork.start > poll.fieldwork.end) {
		issues.push(`fieldwork starts (${poll.fieldwork.start}) after it ends (${poll.fieldwork.end})`);
	}
	if (poll.published.date < poll.fieldwork.start) {
		issues.push(`publication date ${poll.published.date} is before fieldwork started`);
	}

	for (const region of REGIONS) {
		const shares = poll.regions[region].shares;
		for (const id of Object.keys(shares)) {
			if (!known.has(id)) issues.push(`${region}: unknown party "${id}"`);
		}
		const total = Object.values(shares).reduce((sum, value) => sum + value, 0);
		if (total > 100 + SHARE_SUM_TOLERANCE) {
			issues.push(`${region}: shares add up to ${total.toFixed(1)} %, more than 100 %`);
		}
		const reported = Object.entries(shares)
			.filter(([id]) => id !== othersId)
			.reduce((sum, [, value]) => sum + value, 0);
		if (reported < MIN_REPORTED_SHARE) {
			issues.push(`${region}: named parties only cover ${reported.toFixed(1)} % of the vote`);
		}
		for (const id of requiredParties(region, context.constituencies, context.baseline)) {
			if (shares[id] === undefined) issues.push(`${region}: missing required party "${id}"`);
		}
	}

	if (poll.projection) {
		const seats = Object.values(poll.projection.seats).reduce((sum, value) => sum + value, 0);
		if (seats !== CHAMBER_SEATS) issues.push(`projection has ${seats} seats, not ${CHAMBER_SEATS}`);
		for (const id of Object.keys(poll.projection.seats)) {
			if (!known.has(id)) issues.push(`projection: unknown party "${id}"`);
		}
	}
	return issues;
}
