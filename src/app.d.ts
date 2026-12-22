import type { Locale } from '#core/locales.ts';
import type { Messages } from '#lib/i18n/types.ts';

// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface PageData {
			/** Set by `src/routes/[lang=lang]/+layout.server.ts`. */
			locale?: Locale;
			messages?: Messages;
		}
	}
}

export {};
