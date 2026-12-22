import { LOCALE_NAMES, LOCALES } from '#core/locales.ts';
import { catalogues } from '#lib/server/messages.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	choices: LOCALES.map((locale) => ({
		locale,
		name: LOCALE_NAMES[locale],
		title: catalogues[locale]['meta.title'],
		label: catalogues[locale]['root.continue']
	}))
});
