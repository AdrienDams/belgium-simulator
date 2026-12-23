import { expect, it } from 'vitest';
import { catalogues } from './messages.ts';

const placeholders = (message = '') => (message.match(/\{\w+\}/g) ?? []).sort();

it.each(Object.entries(catalogues))('%s has the same messages as English', (_, messages) => {
	expect(Object.keys(messages).sort()).toEqual(Object.keys(catalogues.en).sort());
	const translated: Record<string, string> = messages;
	for (const [key, english] of Object.entries(catalogues.en)) {
		expect(translated[key]!.trim(), key).not.toBe('');
		expect(placeholders(translated[key]), key).toEqual(placeholders(english));
	}
});
