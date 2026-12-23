import { OTHERS, type LanguageGroup } from '#core/constants.ts';
import type { Party, Poll, Preset } from '#core/schema.ts';
import {
	applySeatChanges,
	changedParties,
	partySeats,
	setPartySeats,
	summarizeCoalition,
	type SeatMap
} from '#core/seats.ts';

/** Where the seats come from: this site's calculation, or the pollster's own projection. */
export type SeatSource = 'calc' | 'projection';

export interface SimulatorData {
	/** From left to right in the chamber. */
	parties: Party[];
	presets: Preset[];
	poll: Poll;
	calculated: SeatMap;
	/** The pollster's projection, when it published one for this poll. */
	projection: SeatMap | null;
}

/** The interactive state of the simulator: the source of the seats, the edits and the coalition. */
export class Simulator {
	readonly data: SimulatorData;
	readonly #defaultSource: SeatSource;

	source = $state<SeatSource>('calc');
	seats = $state.raw<SeatMap>({});
	/** Party ids, from left to right in the chamber. */
	coalition = $state.raw<string[]>([]);
	editing = $state(false);
	/** True when the page was opened from a link whose seat edits were made against an older poll. */
	staleLink = $state(false);
	/** The party pointed at in the chamber or the party list. Not part of a shared link. */
	highlighted = $state<string | null>(null);

	/** The seats of the selected source, before any edit. */
	readonly defaults = $derived.by(
		() => (this.source === 'projection' && this.data.projection) || this.data.calculated
	);
	readonly #changed = $derived.by(() => changedParties(this.seats, this.defaults));
	readonly modified = $derived.by(() => this.#changed.length > 0);
	readonly summary = $derived.by(() => summarizeCoalition(this.seats, this.coalition));

	constructor(data: SimulatorData) {
		this.data = data;
		this.#defaultSource = data.projection ? 'projection' : 'calc';
		this.source = this.#defaultSource;
		this.seats = this.defaults;
	}

	/**
	 * The parties to list. "Others" is left out while it has no seats, unless it is in the coalition
	 * (from a shared link) or an edit took its seats, so that it can still be removed or restored.
	 */
	get listedParties(): Party[] {
		return this.data.parties.filter(
			({ id }) =>
				id !== OTHERS || this.has(id) || this.seatsOf(id) > 0 || partySeats(this.defaults, id) > 0
		);
	}

	seatsOf(id: string): number {
		return partySeats(this.seats, id);
	}

	has(id: string): boolean {
		return this.coalition.includes(id);
	}

	/** The known parties among `ids`, from left to right in the chamber. */
	partiesIn(ids: readonly string[]): Party[] {
		return this.data.parties.filter((p) => ids.includes(p.id));
	}

	setCoalition(ids: readonly string[]): void {
		this.coalition = this.partiesIn(ids).map((p) => p.id);
	}

	toggle(id: string): void {
		this.setCoalition(
			this.has(id) ? this.coalition.filter((p) => p !== id) : [...this.coalition, id]
		);
	}

	isPreset({ parties }: Preset): boolean {
		return parties.length === this.coalition.length && parties.every((id) => this.has(id));
	}

	setSeats(id: string, group: LanguageGroup, value: number): void {
		this.seats = setPartySeats(this.seats, id, group, value);
	}

	/** Restores the seats of the selected source. The coalition is kept. */
	reset(): void {
		this.seats = this.defaults;
		this.staleLink = false;
	}

	/** Switches between the calculation and the projection. Seat edits are discarded. */
	setSource(source: SeatSource): void {
		this.source = source;
		this.reset();
	}

	/** The state as a query string, e.g. `c=nva.mr.le&s=nva_20_0.vb_24_0&p=ipsos-2026-12-16`. */
	toQuery(): string {
		const query: string[] = [];
		if (this.coalition.length > 0) query.push(`c=${this.coalition.join('.')}`);
		if (this.source !== this.#defaultSource) query.push(`src=${this.source}`);
		if (this.modified) {
			const seats = this.#changed.map((id) => `${id}_${this.seats[id]!.nl}_${this.seats[id]!.fr}`);
			query.push(`s=${seats.join('.')}`, `p=${this.data.poll.id}`);
		}
		return query.join('&');
	}

	/** Restores the state from a shared link. Unknown parties and malformed values are ignored. */
	loadQuery(params: URLSearchParams): void {
		this.setCoalition((params.get('c') ?? '').split('.'));

		const source = params.get('src');
		if (source === 'calc' || (source === 'projection' && this.data.projection)) {
			this.source = source;
		}

		const changes: SeatMap = {};
		for (const entry of (params.get('s') ?? '').split('.')) {
			const [, id, nl, fr] = /^(.+)_(\d{1,3})_(\d{1,3})$/.exec(entry) ?? [];
			if (id && this.partiesIn([id]).length > 0) changes[id] = { nl: Number(nl), fr: Number(fr) };
		}
		this.seats = applySeatChanges(this.defaults, changes);

		const poll = params.get('p');
		this.staleLink = Object.keys(changes).length > 0 && poll !== null && poll !== this.data.poll.id;
	}
}
