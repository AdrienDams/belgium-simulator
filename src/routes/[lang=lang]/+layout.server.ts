import { catalogues } from '#lib/server/messages.ts';
import type { LayoutServerLoad } from './$types';

/** Each page ships only the catalogue of its own language. */
export const load: LayoutServerLoad = ({ params }) => ({
	locale: params.lang,
	messages: catalogues[params.lang]
});
