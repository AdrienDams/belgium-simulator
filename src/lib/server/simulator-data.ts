/** Everything the simulator page needs. Runs at build time: invalid data fails the build. */
import { parties } from '#core/data.ts';
import { PresetsSchema } from '#core/schema.ts';
import { proportionalSwing, splitProjection } from '#core/swing.ts';
import { parsePoll } from '#core/validate-poll.ts';
import pollJson from '#data/poll.json';
import presetsJson from '#data/presets.json';
import type { SimulatorData } from '#lib/simulator.svelte.ts';

const poll = parsePoll(pollJson);
const calculated = proportionalSwing(poll.shares);

export const simulatorData: SimulatorData = {
	parties,
	presets: PresetsSchema.parse(presetsJson),
	poll,
	calculated,
	projection: poll.projection && splitProjection(poll.projection.seats, calculated)
};
