import { describe, expect, it } from 'vitest';
import { LOCALES } from '#core/locales.ts';
import de from '#messages/de.json';
import en from '#messages/en.json';
import fr from '#messages/fr.json';
import nl from '#messages/nl.json';
import { placeholders } from './format.ts';

const catalogues: Record<string, Record<string, string>> = { en, fr, nl, de };

describe('message catalogues', () => {
	it('exist for every supported language', () => {
		expect(Object.keys(catalogues).sort()).toEqual([...LOCALES].sort());
	});

	for (const [locale, messages] of Object.entries(catalogues)) {
		it(`${locale} has the same keys as en`, () => {
			expect(Object.keys(messages).sort()).toEqual(Object.keys(en).sort());
		});

		it(`${locale} uses the same placeholders as en`, () => {
			for (const [key, template] of Object.entries(en)) {
				expect(placeholders(messages[key] ?? ''), `${locale}: ${key}`).toEqual(
					placeholders(template)
				);
			}
		});

		it(`${locale} has no empty messages`, () => {
			for (const [key, value] of Object.entries(messages)) {
				expect(value.trim(), `${locale}: ${key}`).not.toBe('');
			}
		});
	}

	it('has both plural forms for every plural key', () => {
		for (const key of Object.keys(en)) {
			if (key.endsWith('_one')) expect(en).toHaveProperty(key.replace(/_one$/, '_other'));
			if (key.endsWith('_other')) expect(en).toHaveProperty(key.replace(/_other$/, '_one'));
		}
	});
});
