import type { Exclusion, Party, Poll, Preset } from '#core/schema.ts';
import type { SeatMap } from '#core/seat-map.ts';
import type { SeatSource } from '#core/url-state.ts';

/** Everything the simulator page needs, validated at build time and serialised into the page. */
export interface SimulatorData {
	/** Sorted left to right. */
	parties: Party[];
	presets: Preset[];
	exclusions: Exclusion[];
	poll: Poll;
	/** Seats from this site's calculation (proportional swing). */
	calc: SeatMap;
	/** The pollster's own projection, when it published one for this poll. */
	projection: SeatMap | null;
	defaultSource: SeatSource;
}
