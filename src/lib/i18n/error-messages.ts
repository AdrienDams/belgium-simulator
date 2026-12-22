import de from '#messages/de.json';
import en from '#messages/en.json';
import fr from '#messages/fr.json';
import nl from '#messages/nl.json';
import type { Locale } from '#core/locales.ts';

/** The two strings of the error page, in every language (it can render without a `[lang]` route). */
export const errorMessages: Record<Locale, { title: string; back: string }> = Object.fromEntries(
	Object.entries({ en, fr, nl, de }).map(([locale, m]) => [
		locale,
		{ title: m['error.title'], back: m['error.back'] }
	])
) as Record<Locale, { title: string; back: string }>;
