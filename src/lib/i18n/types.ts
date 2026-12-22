import type en from '#messages/en.json';

/** English is the reference catalogue: every other catalogue must have exactly the same keys. */
export type Messages = typeof en;
export type MessageKey = keyof Messages;

/** Keys that have `_one` and `_other` variants, without the suffix. */
export type PluralKey = {
	[K in MessageKey]: K extends `${infer Base}_one`
		? `${Base}_other` extends MessageKey
			? Base
			: never
		: never;
}[MessageKey];

export type MessageParams = Record<string, string | number>;
