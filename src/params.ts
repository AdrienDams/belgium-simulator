import { defineParams } from '@sveltejs/kit/params';
import { isLocale } from '#core/locales.ts';

export const params = defineParams({
	/** `/en/`, `/fr/`, `/nl/`, `/de/`. */
	lang: (param) => (isLocale(param) ? param : undefined)
});
