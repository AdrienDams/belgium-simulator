import type { GroupSeats, SeatMap } from './seat-map';

/** Where the default seat distribution comes from: this site's calculation or the pollster's projection. */
export type SeatSource = 'calc' | 'projection';

export interface ShareState {
	coalition: string[];
	/** Seat counts that differ from the defaults, per party. */
	overrides: Record<string, GroupSeats>;
	source: SeatSource | null;
	/** Poll the overrides were made against, used to flag links made with an older poll. */
	pollId: string | null;
}

const ENTRY = '.';
const FIELD = '_';
const OVERRIDE = /^([a-z][a-z0-9-]*)_(\d{1,3})_(\d{1,3})$/;

export interface EncodeInput {
	coalition: readonly string[];
	seats: SeatMap;
	defaults: SeatMap;
	source: SeatSource;
	defaultSource: SeatSource;
	pollId: string;
}

/**
 * Serialises the simulator state into a query string (without "?"), using only URL-safe
 * characters, e.g. `c=nva.mr.le&s=nva_20_0.vb_24_0&p=ipsos-2026-12-16`.
 */
export function encodeShareState(input: EncodeInput): string {
	const params = new URLSearchParams();
	if (input.coalition.length > 0) params.set('c', input.coalition.join(ENTRY));
	if (input.source !== input.defaultSource) params.set('src', input.source);
	const overrides: string[] = [];
	for (const [id, seats] of Object.entries(input.seats)) {
		const base = input.defaults[id] ?? { nl: 0, fr: 0 };
		if (seats.nl !== base.nl || seats.fr !== base.fr) {
			overrides.push([id, seats.nl, seats.fr].join(FIELD));
		}
	}
	if (overrides.length > 0) {
		params.set('s', overrides.join(ENTRY));
		params.set('p', input.pollId);
	}
	return params.toString();
}

/** Parses a query string. Unknown parties and malformed entries are ignored rather than rejected. */
export function decodeShareState(search: string, knownIds: ReadonlySet<string>): ShareState {
	const params = new URLSearchParams(search);
	const coalition: string[] = [];
	for (const id of (params.get('c') ?? '').split(ENTRY)) {
		if (knownIds.has(id) && !coalition.includes(id)) coalition.push(id);
	}
	const overrides: Record<string, GroupSeats> = {};
	for (const entry of (params.get('s') ?? '').split(ENTRY)) {
		const match = OVERRIDE.exec(entry);
		if (!match) continue;
		const [, id, nl, fr] = match;
		if (!id || !knownIds.has(id)) continue;
		overrides[id] = { nl: Number(nl), fr: Number(fr) };
	}
	const src = params.get('src');
	const source: SeatSource | null = src === 'calc' || src === 'projection' ? src : null;
	const poll = params.get('p');
	return {
		coalition,
		overrides,
		source,
		pollId: poll && /^[a-z0-9-]+$/.test(poll) ? poll : null
	};
}
