import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import exclusionsJson from '../data/exclusions.json';
import presetsJson from '../data/presets.json';
import { contrastRatio, inkOn } from './color';
import { LOCALES } from './locales';
import { COLOR_BLIND_PALETTE } from './palette';
import { ExclusionsSchema, LocalizedSchema, PresetsSchema } from './schema';
import { parties } from './test-fixtures';

describe('data files', () => {
	it('define a string for every supported locale', () => {
		expect(Object.keys(LocalizedSchema.shape)).toEqual([...LOCALES]);
	});

	it('validate presets and exclusions against known parties', () => {
		const ids = new Set(parties.map((p) => p.id));
		for (const preset of PresetsSchema.parse(presetsJson)) {
			for (const id of preset.parties) expect(ids.has(id), `${preset.id}: ${id}`).toBe(true);
		}
		expect(() => ExclusionsSchema.parse(exclusionsJson)).not.toThrow();
	});

	it('lists every official colour on which white text falls short of 4.5:1', () => {
		// The official colours are shown unchanged, even where white text on them is
		// hard to read. The README lists these parties; a new one must be added on purpose.
		const lowContrast = parties
			.filter((p) => contrastRatio(p.color, '#FFFFFF') < 4.5)
			.map((p) => p.id);
		expect(lowContrast).toEqual([
			'pvda-ptb',
			'ecolo',
			'groen',
			'ps',
			'vooruit',
			'defi',
			'le',
			'cdv',
			'nva',
			'vb'
		]);
	});

	it('gives the source of every official colour', () => {
		for (const party of parties) {
			if (party.isOthers) continue;
			expect(party.colorSource.url, party.id).toMatch(/^https:\/\//);
			expect(party.colorSource.retrieved, party.id).toBeTruthy();
		}
	});

	describe('colour-blind palette', () => {
		const key = (p: (typeof parties)[number]) => `${p.colorBlind.color}/${p.colorBlind.hatched}`;

		it('gives every party its own colour and hatching combination', () => {
			expect(new Set(parties.map(key)).size).toBe(parties.length);
		});

		it('never gives the same colour to neighbours in the chamber', () => {
			for (let i = 1; i < parties.length; i++) {
				const [left, right] = [parties[i - 1]!, parties[i]!];
				expect(left.colorBlind.color, `${left.id} and ${right.id}`).not.toBe(
					right.colorBlind.color
				);
			}
		});

		it('hatches only the second party with a colour', () => {
			for (const party of parties.filter((p) => p.colorBlind.hatched)) {
				const twin = parties.find(
					(p) => p.colorBlind.color === party.colorBlind.color && !p.colorBlind.hatched
				);
				expect(twin, party.id).toBeDefined();
			}
		});

		it('keeps grey for "Others"', () => {
			for (const party of parties) {
				expect(party.colorBlind.color === 'grey', party.id).toBe(party.isOthers === true);
			}
		});

		it.each(parties.map((p) => [p.id, COLOR_BLIND_PALETTE[p.colorBlind.color]] as const))(
			'%s: badge text reaches 4.5:1 and the seats 3:1 against the page',
			(_, color) => {
				expect(contrastRatio(color, inkOn(color))).toBeGreaterThanOrEqual(4.5);
				expect(contrastRatio(color, '#1B1B1B')).toBeGreaterThanOrEqual(3);
			}
		);
	});

	it('credits every logo it ships', () => {
		for (const party of parties) {
			if (party.logo) {
				expect(party.logo.source).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
				expect(existsSync(new URL(`../static/${party.logo.file}`, import.meta.url)), party.id).toBe(
					true
				);
			} else if (!party.isOthers) {
				expect(party.logoNote, party.id).toBeTruthy();
			}
		}
	});

	it('ships no logo file that is not credited', () => {
		const credited = new Set(parties.flatMap((p) => (p.logo ? [p.logo.file] : [])));
		for (const file of readdirSync(new URL('../static/logos', import.meta.url))) {
			expect(credited.has(`logos/${file}`), file).toBe(true);
		}
	});
});
