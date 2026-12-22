import baseline from '#data/baseline-2024.json';
import constituencies from '#data/constituencies.json';
import exclusions from '#data/exclusions.json';
import parties from '#data/parties.json';
import poll from '#data/poll.json';
import presets from '#data/presets.json';
import { computeSeatScenarios, parseDataset } from '#core/dataset.ts';
import type { SimulatorData } from '#lib/types.ts';

let cached: SimulatorData | undefined;

/**
 * Validates the data files and computes both seat distributions. Runs at build time only: an
 * invalid data file fails the build instead of shipping a broken page.
 */
export function simulatorData(): SimulatorData {
	if (cached) return cached;
	const dataset = parseDataset({ parties, constituencies, baseline, presets, exclusions, poll });
	const scenarios = computeSeatScenarios(dataset);
	cached = {
		parties: dataset.parties,
		presets: dataset.presets,
		exclusions: dataset.exclusions,
		poll: dataset.poll,
		calc: scenarios.calc.seats,
		projection: scenarios.projection,
		defaultSource: scenarios.defaultSource
	};
	return cached;
}
