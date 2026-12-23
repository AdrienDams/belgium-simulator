import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import presets from '../data/presets.json';
import { OTHERS } from './constants';
import { parties } from './data';

it('uses known parties in the presets', () => {
	const ids = parties.map((p) => p.id);
	for (const preset of presets) expect(ids).toEqual(expect.arrayContaining(preset.parties));
});

it('can tell every party apart in the colour-blind palette', () => {
	const looks = parties.map(({ colorBlind }) => `${colorBlind.color} ${colorBlind.hatched}`);
	expect(new Set(looks).size).toBe(parties.length);
	// Neighbours in the chamber never share a colour, even hatched.
	parties.slice(1).forEach((party, i) => {
		expect(party.colorBlind.color, party.id).not.toBe(parties[i]!.colorBlind.color);
	});
});

it('gives the source of every official colour and credits every logo', () => {
	const real = parties.filter((p) => p.id !== OTHERS);
	for (const { id, colorSource, logo, logoNote } of real) {
		expect(colorSource.url, id).toBeTruthy();
		expect(logo ?? logoNote, id).toBeTruthy();
	}
	const credited = parties.flatMap((p) => p.logo?.file ?? []);
	const shipped = readdirSync(new URL('../static/logos', import.meta.url));
	expect(shipped.map((file) => `logos/${file}`).sort()).toEqual(credited.sort());
});
