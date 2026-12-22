import de from '#messages/de.json';
import en from '#messages/en.json';
import fr from '#messages/fr.json';
import nl from '#messages/nl.json';
import type { Locale } from '#core/locales.ts';
import type { Messages } from '#lib/i18n/types.ts';

/** All catalogues. Typed against English, so a missing key fails `svelte-check`. */
export const catalogues: Record<Locale, Messages> = { en, fr, nl, de };
