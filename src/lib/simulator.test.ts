import { describe, expect, it } from 'vitest';
import { groupTotals } from '#core/seats.ts';
import { simulatorData } from './server/simulator-data.ts';
import { Simulator, type SimulatorData } from './simulator.svelte.ts';

/** Without the current poll's own projection, if any, so that a new poll does not break the tests. */
const data: SimulatorData = { ...simulatorData, projection: null };
const { calculated } = data;
const projected: SimulatorData = {
	...data,
	projection: {
		...calculated,
		vb: { nl: calculated.vb!.nl - 1, fr: 0 },
		others: { nl: 1, fr: 0 }
	}
};
const arizona = data.presets.find((p) => p.id === 'arizona')!;

function open(query: string, from = data): Simulator {
	const sim = new Simulator(from);
	sim.loadQuery(new URLSearchParams(query));
	return sim;
}

describe('Simulator', () => {
	it('starts from the poll with an empty coalition', () => {
		const sim = new Simulator(data);
		const { nl, fr } = groupTotals(sim.seats);
		expect(nl + fr).toBe(150);
		expect(sim.coalition).toEqual([]);
		expect(sim.modified).toBe(false);
	});

	it('keeps the coalition in chamber order, and recognises presets', () => {
		const sim = new Simulator(data);
		for (const id of ['nva', 'pvda-ptb', 'mr']) sim.toggle(id);
		expect(sim.coalition).toEqual(['pvda-ptb', 'mr', 'nva']);
		sim.toggle('pvda-ptb');
		expect(sim.summary.seats).toBe(sim.seatsOf('mr') + sim.seatsOf('nva'));

		sim.setCoalition(arizona.parties);
		expect(sim.isPreset(arizona)).toBe(true);
		sim.toggle('le');
		expect(sim.isPreset(arizona)).toBe(false);
	});

	it('lists "Others" only when it has seats or is in the coalition', () => {
		const lists = (sim: Simulator) => sim.listedParties.some((p) => p.id === 'others');
		expect(lists(new Simulator(data))).toBe(false);
		expect(lists(open('c=others'))).toBe(true);

		// It stays listed when an edit takes the seat that the projection gave it.
		const sim = new Simulator(projected);
		expect(lists(sim)).toBe(true);
		sim.setSeats('others', 'nl', 0);
		expect(lists(sim)).toBe(true);
	});

	it('edits seats, and resets them to the poll', () => {
		const sim = new Simulator(data);
		sim.setSeats('nva', 'nl', sim.seats.nva!.nl - 3);
		expect(sim.summary.unallocated).toBe(3);
		expect(sim.modified).toBe(true);
		sim.reset();
		expect(sim.seats).toEqual(calculated);
		expect(sim.modified).toBe(false);
	});

	it('starts from the projection when there is one, and can switch to the calculation', () => {
		const sim = new Simulator(projected);
		expect(sim.seats).toEqual(projected.projection);
		sim.setSource('calc');
		expect(sim.seats).toEqual(calculated);
		expect(sim.toQuery()).toBe('src=calc');
		expect(open('src=calc', projected).seats).toEqual(calculated);
		expect(open('src=projection').source).toBe('calc');
	});
});

describe('shared links', () => {
	it('restore the coalition and the seat edits', () => {
		const sim = new Simulator(data);
		expect(sim.toQuery()).toBe('');
		sim.setCoalition(['nva', 'mr']);
		sim.setSeats('pvda-ptb', 'nl', 2);
		sim.highlighted = 'vb';
		const { fr } = sim.seats['pvda-ptb']!;
		expect(sim.toQuery()).toBe(`c=mr.nva&s=pvda-ptb_2_${fr}&p=${data.poll.id}`);

		const copy = open(sim.toQuery());
		expect(copy.coalition).toEqual(sim.coalition);
		expect(copy.seats).toEqual(sim.seats);
		expect(copy.staleLink).toBe(false);
	});

	it('are flagged when their seat edits were made against an older poll', () => {
		const sim = open('c=nva&s=nva_10_0&p=ipsos-2020-01-01');
		expect(sim.seats.nva).toEqual({ nl: 10, fr: 0 });
		expect(sim.staleLink).toBe(true);
		sim.reset();
		expect(sim.staleLink).toBe(false);
	});

	it('ignore unknown parties, duplicates and malformed values', () => {
		const sim = open('c=nva.zzz.nva&s=zzz_1_1.constructor_1_1.mr_x_1.nva_9999_0&src=evil&p=x');
		expect(sim.coalition).toEqual(['nva']);
		expect(sim.seats).toEqual(calculated);
		expect(sim.source).toBe('calc');
		expect(sim.staleLink).toBe(false);
	});
});
