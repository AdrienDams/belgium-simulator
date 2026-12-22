import type { z } from 'zod';
import { seatMapFromProjection } from './projection';
import {
	BaselineSchema,
	ConstituenciesSchema,
	ExclusionsSchema,
	PartiesSchema,
	PollSchema,
	PresetsSchema,
	type Baseline,
	type Constituency,
	type Exclusion,
	type Party,
	type Poll,
	type Preset
} from './schema';
import type { SeatMap } from './seat-map';
import { proportionalSwing, type SwingResult } from './swing';
import type { SeatSource } from './url-state';
import { pollIssues } from './validate-poll';

export interface RawDataset {
	parties: unknown;
	constituencies: unknown;
	baseline: unknown;
	presets: unknown;
	exclusions: unknown;
	poll: unknown;
}

export interface Dataset {
	/** Sorted by `order` (left to right). */
	parties: Party[];
	constituencies: Constituency[];
	baseline: Baseline;
	presets: Preset[];
	exclusions: Exclusion[];
	poll: Poll;
}

export class DatasetError extends Error {
	constructor(issues: string[]) {
		super(`invalid data:\n- ${issues.join('\n- ')}`);
		this.name = 'DatasetError';
	}
}

function check<T>(
	issues: string[],
	name: string,
	schema: z.ZodType<T>,
	value: unknown
): T | undefined {
	const result = schema.safeParse(value);
	if (result.success) return result.data;
	for (const issue of result.error.issues) {
		issues.push(`${name}: ${issue.path.join('.') || '(root)'}: ${issue.message}`);
	}
	return undefined;
}

/** Validates every data file and the links between them. Throws a `DatasetError` listing all problems. */
export function parseDataset(raw: RawDataset): Dataset {
	const issues: string[] = [];
	const parties = check(issues, 'parties', PartiesSchema, raw.parties);
	const constituencies = check(issues, 'constituencies', ConstituenciesSchema, raw.constituencies);
	const baseline = check(issues, 'baseline', BaselineSchema, raw.baseline);
	const presets = check(issues, 'presets', PresetsSchema, raw.presets);
	const exclusions = check(issues, 'exclusions', ExclusionsSchema, raw.exclusions);
	const poll = check(issues, 'poll', PollSchema, raw.poll);
	if (!parties || !constituencies || !baseline || !presets || !exclusions || !poll) {
		throw new DatasetError(issues);
	}

	const known = new Set(parties.map((p) => p.id));
	const unknown = (where: string, id: string) => {
		if (!known.has(id)) issues.push(`${where}: unknown party "${id}"`);
	};
	for (const constituency of constituencies) {
		const result = baseline.constituencies[constituency.id];
		if (!result) {
			issues.push(`baseline: missing constituency "${constituency.id}"`);
			continue;
		}
		Object.keys(result.votes).forEach((id) => unknown(`baseline.${constituency.id}.votes`, id));
		Object.keys(result.seats).forEach((id) => unknown(`baseline.${constituency.id}.seats`, id));
		const seats = Object.values(result.seats).reduce((a, b) => a + b, 0);
		if (seats !== constituency.seats) {
			issues.push(
				`baseline: ${constituency.id} has ${seats} seats, expected ${constituency.seats}`
			);
		}
	}
	for (const id of Object.keys(baseline.constituencies)) {
		if (!constituencies.some((c) => c.id === id))
			issues.push(`baseline: unknown constituency "${id}"`);
	}
	for (const preset of presets) preset.parties.forEach((id) => unknown(`presets.${preset.id}`, id));
	for (const exclusion of exclusions) {
		exclusion.parties.forEach((id) => unknown('exclusions', id));
		if (exclusion.parties[0] === exclusion.parties[1]) {
			issues.push(`exclusions: a party cannot exclude itself (${exclusion.parties[0]})`);
		}
	}
	issues.push(...pollIssues(poll, { parties, constituencies, baseline }).map((i) => `poll: ${i}`));
	if (issues.length > 0) throw new DatasetError(issues);

	return {
		parties: [...parties].sort((a, b) => a.order - b.order),
		constituencies,
		baseline,
		presets,
		exclusions,
		poll
	};
}

export interface SeatScenarios {
	calc: SwingResult;
	/** The pollster's projection, when one matches the selected poll. */
	projection: SeatMap | null;
	defaultSource: SeatSource;
}

/** Computes both seat distributions. The pollster's projection is the default when available. */
export function computeSeatScenarios(dataset: Dataset): SeatScenarios {
	const calc = proportionalSwing({
		parties: dataset.parties,
		constituencies: dataset.constituencies,
		baseline: dataset.baseline,
		regions: dataset.poll.regions
	});
	const projection = dataset.poll.projection
		? seatMapFromProjection(dataset.poll.projection.seats, dataset.parties, calc.seats)
		: null;
	return { calc, projection, defaultSource: projection ? 'projection' : 'calc' };
}
