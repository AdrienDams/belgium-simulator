import type { Handle } from '@sveltejs/kit/hooks';
import { DEFAULT_LOCALE, isLocale } from '#core/locales.ts';

/** Sets `<html lang>` for each prerendered page from its `[lang]` segment. */
export const handle: Handle = ({ event, resolve }) => {
	const lang = isLocale(event.params.lang) ? event.params.lang : DEFAULT_LOCALE;
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', lang)
	});
};
