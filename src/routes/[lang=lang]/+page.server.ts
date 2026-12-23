import { LOCALES } from '#core/locales.ts';
import { simulatorData } from '#lib/server/simulator-data.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => LOCALES.map((lang) => ({ lang }));

export const load: PageServerLoad = () => ({ simulator: simulatorData });
