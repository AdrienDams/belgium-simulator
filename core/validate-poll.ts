import { CHAMBER_SEATS, OTHERS, REGIONS, type Region } from './constants';
import { constituencies, parties } from './data';
import { PollSchema, type Poll } from './schema';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Parties a complete poll must report in a region: those that won a seat there in 2024. */
export function requiredParties(region: Region): string[] {
	const local = constituencies.filter((c) => c.region === region);
	return [...new Set(local.flatMap((c) => Object.keys(c.seats)))].sort();
}

/** Checks a poll against the schema, the known parties and common sense. Throws if it is invalid. */
export function parsePoll(value: unknown): Poll {
	const poll = PollSchema.parse(value);
	const issues: string[] = [];
	const checkParties = (where: string, values: Record<string, number>) => {
		for (const id of Object.keys(values)) {
			if (!parties.some((p) => p.id === id)) issues.push(`${where}: unknown party "${id}"`);
		}
	};

	const { start, end } = poll.fieldwork;
	if (start > end) issues.push(`fieldwork starts (${start}) after it ends (${end})`);
	if (poll.published && poll.published < start) {
		issues.push(`publication date ${poll.published} is before fieldwork started`);
	}

	for (const region of REGIONS) {
		const shares = poll.shares[region];
		checkParties(region, shares);
		for (const id of requiredParties(region)) {
			if (shares[id] === undefined) issues.push(`${region}: missing required party "${id}"`);
		}
		const total = sum(Object.values(shares));
		const named = total - (shares[OTHERS] ?? 0);
		// The margin allows for rounded figures.
		if (total > 101.5) issues.push(`${region}: shares add up to ${total.toFixed(1)} %`);
		if (named < 60) issues.push(`${region}: named parties only cover ${named.toFixed(1)} %`);
	}

	if (poll.projection) {
		checkParties('projection', poll.projection.seats);
		const seats = sum(Object.values(poll.projection.seats));
		if (seats !== CHAMBER_SEATS) issues.push(`projection has ${seats} seats, not ${CHAMBER_SEATS}`);
	}

	if (issues.length > 0) throw new Error(`invalid poll:\n- ${issues.join('\n- ')}`);
	return poll;
}
