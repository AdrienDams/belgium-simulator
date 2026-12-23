import { summarizeCoalition, type CoalitionSummary } from '#core/coalition.ts';
import type { LanguageGroup } from '#core/constants.ts';
import type { Party, Preset } from '#core/schema.ts';
import { applySeatOverrides, setPartySeats, unallocatedSeats } from '#core/seat-pool.ts';
import { cloneSeatMap, partySeats, seatMapsEqual, type SeatMap } from '#core/seat-map.ts';
import { decodeShareState, encodeShareState, type SeatSource } from '#core/url-state.ts';
import type { SimulatorData } from '#lib/types.ts';
import { indexParties, type PartyIndex } from './party-index.ts';

/**
 * The interactive state of the simulator: which seat distribution is used, the (possibly edited)
 * seats, and the selected coalition. All calculations are delegated to the pure functions in
 * `core/`; this class only holds state and derives summaries from it.
 */
export class Simulator {
	readonly data: SimulatorData;
	readonly #parties: PartyIndex;

	source = $state<SeatSource>('calc');
	seats = $state.raw<SeatMap>({});
	coalition = $state.raw<string[]>([]);
	editing = $state(false);
	/** True when the page was opened from a link whose seat edits were made against an older poll. */
	staleLink = $state(false);
	/**
	 * The party pointed at in the chamber or the party list (hover, keyboard focus or tap), whose
	 * seats and card stand out. Display only: it is not part of a shared link.
	 */
	highlighted = $state<string | null>(null);

	/** The seat distribution of the selected source, before any edit. */
	readonly defaults: SeatMap;
	readonly summary: CoalitionSummary;
	readonly modified: boolean;
	readonly unallocated: number;

	constructor(data: SimulatorData) {
		this.data = data;
		this.#parties = indexParties(data.parties);
		this.defaults = $derived(
			this.source === 'projection' && data.projection ? data.projection : data.calc
		);
		this.summary = $derived(summarizeCoalition(this.seats, this.coalition));
		this.modified = $derived(!seatMapsEqual(this.seats, this.defaults));
		this.unallocated = $derived(unallocatedSeats(this.seats));
		this.source = data.defaultSource;
		this.seats = cloneSeatMap(this.defaults);
	}

	get hasProjection(): boolean {
		return this.data.projection !== null;
	}

	party(id: string): Party | undefined {
		return this.data.parties.find((p) => p.id === id);
	}

	/**
	 * The parties to list. "Others" is left out while it has no seats, unless it is in the coalition
	 * (from a shared link) or an edit took its seats, so that it can still be removed or restored.
	 */
	get listedParties(): Party[] {
		return this.data.parties.filter(
			({ id, isOthers }) =>
				!isOthers || this.has(id) || this.seatsOf(id) > 0 || partySeats(this.defaults, id) > 0
		);
	}

	seatsOf(id: string): number {
		return partySeats(this.seats, id);
	}

	has(id: string): boolean {
		return this.coalition.includes(id);
	}

	toggle(id: string): void {
		this.coalition = this.has(id)
			? this.coalition.filter((p) => p !== id)
			: this.#parties.sort([...this.coalition, id]);
	}

	clear(): void {
		this.coalition = [];
	}

	applyPreset(preset: Preset): void {
		this.coalition = this.#parties.sort(preset.parties);
	}

	isPreset(preset: Preset): boolean {
		const wanted = this.#parties.sort(preset.parties);
		return (
			wanted.length === this.coalition.length && wanted.every((id, i) => this.coalition[i] === id)
		);
	}

	setSeats(id: string, group: LanguageGroup, value: number): void {
		this.seats = setPartySeats(this.seats, id, group, value);
	}

	/** Restores the seats of the selected source ("reset to latest poll"). The coalition is kept. */
	reset(): void {
		this.seats = cloneSeatMap(this.defaults);
		this.staleLink = false;
	}

	/** Switches between this site's calculation and the pollster's projection. Seat edits are discarded. */
	setSource(source: SeatSource): void {
		if (source === 'projection' && !this.hasProjection) return;
		this.source = source;
		this.reset();
	}

	/** The query string (without "?") that reproduces the current state. */
	toQuery(): string {
		return encodeShareState({
			coalition: this.coalition,
			seats: this.seats,
			defaults: this.defaults,
			source: this.source,
			defaultSource: this.data.defaultSource,
			pollId: this.data.poll.id
		});
	}

	/** Restores the state from a shared link. Invalid parts are ignored. */
	loadQuery(search: string): void {
		const state = decodeShareState(search, this.#parties.ids);
		this.coalition = this.#parties.sort(state.coalition);
		if (state.source && (state.source === 'calc' || this.hasProjection)) this.source = state.source;
		const hasOverrides = Object.keys(state.overrides).length > 0;
		this.seats = hasOverrides
			? applySeatOverrides(this.defaults, state.overrides)
			: cloneSeatMap(this.defaults);
		this.staleLink = hasOverrides && state.pollId !== null && state.pollId !== this.data.poll.id;
	}
}
