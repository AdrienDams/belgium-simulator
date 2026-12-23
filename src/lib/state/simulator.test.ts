import { describe, expect, it } from 'vitest';
import { totalSeats } from '#core/seat-map.ts';
import { simulatorData } from '#lib/server/dataset.ts';
import type { SimulatorData } from '#lib/types.ts';
import { Simulator } from './simulator.svelte.ts';

const data = simulatorData();
const arizona = data.presets.find((p) => p.id === 'arizona')!;

function withProjection(): SimulatorData {
	const projection = structuredClone(data.calc);
	projection.nva = { nl: projection.nva!.nl + 1, fr: 0 };
	projection.vb = { nl: projection.vb!.nl - 1, fr: 0 };
	return { ...data, projection, defaultSource: 'projection' };
}

describe('Simulator', () => {
	it('starts from the default seats with an empty coalition', () => {
		const sim = new Simulator(data);
		expect(sim.source).toBe(data.defaultSource);
		expect(totalSeats(sim.seats)).toBe(150);
		expect(sim.coalition).toEqual([]);
		expect(sim.modified).toBe(false);
		expect(sim.summary.seats).toBe(0);
	});

	it('toggles parties and keeps the coalition in chamber order', () => {
		const sim = new Simulator(data);
		sim.toggle('nva');
		sim.toggle('pvda-ptb');
		sim.toggle('mr');
		expect(sim.coalition).toEqual(['pvda-ptb', 'mr', 'nva']);
		sim.toggle('pvda-ptb');
		expect(sim.coalition).toEqual(['mr', 'nva']);
		expect(sim.summary.seats).toBe(sim.seatsOf('mr') + sim.seatsOf('nva'));
	});

	it('applies presets and recognises them', () => {
		const sim = new Simulator(data);
		sim.applyPreset(arizona);
		expect(sim.isPreset(arizona)).toBe(true);
		sim.toggle('le');
		expect(sim.isPreset(arizona)).toBe(false);
		sim.clear();
		expect(sim.coalition).toEqual([]);
	});

	it('lists "Others" only when it has seats or is in the coalition', () => {
		const lists = (sim: Simulator) => sim.listedParties.some((p) => p.id === 'others');
		const none = { ...data, projection: null, defaultSource: 'calc' as const };
		const sim = new Simulator(none);
		expect(lists(sim)).toBe(false);
		expect(sim.listedParties).toHaveLength(data.parties.length - 1);
		sim.loadQuery('c=others');
		expect(lists(sim)).toBe(true);
		sim.clear();
		expect(lists(sim)).toBe(false);

		// A projection that gives it a seat: it stays listed when an edit takes that seat away.
		const projection = structuredClone(data.calc);
		projection.vb = { nl: projection.vb!.nl - 1, fr: 0 };
		projection.others = { nl: 1, fr: 0 };
		const projected = new Simulator({ ...data, projection, defaultSource: 'projection' });
		expect(lists(projected)).toBe(true);
		projected.setSeats('others', 'nl', 0);
		expect(lists(projected)).toBe(true);
	});

	it('moves seats to the unallocated pool and back on reset', () => {
		const sim = new Simulator(data);
		const before = sim.seats.nva!.nl;
		sim.setSeats('nva', 'nl', before - 3);
		expect(sim.unallocated).toBe(3);
		expect(sim.modified).toBe(true);
		sim.setSeats('vb', 'nl', 999);
		expect(sim.unallocated).toBe(0);
		expect(totalSeats(sim.seats)).toBe(150);
		sim.reset();
		expect(sim.modified).toBe(false);
		expect(sim.seats.nva!.nl).toBe(before);
	});

	it('round-trips its state through the query string', () => {
		const sim = new Simulator(data);
		sim.applyPreset(arizona);
		sim.setSeats('nva', 'nl', sim.seats.nva!.nl - 2);
		const query = sim.toQuery();

		const copy = new Simulator(data);
		copy.loadQuery(query);
		expect(copy.coalition).toEqual(sim.coalition);
		expect(copy.seats).toEqual(sim.seats);
		expect(copy.staleLink).toBe(false);
	});

	it('keeps the highlighted party out of shared links', () => {
		const sim = new Simulator(data);
		expect(sim.highlighted).toBeNull();
		sim.applyPreset(arizona);
		const query = sim.toQuery();
		sim.highlighted = 'vb';
		expect(sim.toQuery()).toBe(query);
	});

	it('flags seat edits made against an older poll', () => {
		const sim = new Simulator(data);
		sim.loadQuery('c=nva&s=nva_10_0&p=ipsos-2020-01-01');
		expect(sim.coalition).toEqual(['nva']);
		expect(sim.seats.nva).toEqual({ nl: 10, fr: 0 });
		expect(sim.staleLink).toBe(true);
		sim.reset();
		expect(sim.staleLink).toBe(false);
	});

	it('ignores a projection source when the poll has none', () => {
		const sim = new Simulator({ ...data, projection: null, defaultSource: 'calc' });
		sim.loadQuery('src=projection');
		expect(sim.source).toBe('calc');
		sim.setSource('projection');
		expect(sim.source).toBe('calc');
	});

	it('switches between the projection and the calculation', () => {
		const projected = withProjection();
		const sim = new Simulator(projected);
		expect(sim.source).toBe('projection');
		expect(sim.seats).toEqual(projected.projection);
		sim.setSource('calc');
		expect(sim.seats).toEqual(data.calc);
		expect(sim.toQuery()).toBe('src=calc');
	});
});
