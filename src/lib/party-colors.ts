import type { Party } from '#core/schema.ts';

/**
 * Inline custom properties for an element with the `party` class. `src/app.css` turns them into
 * `--party` and `--party-ink`, depending on whether the colour-blind mode is on.
 */
export function partyColors({ color, colorBlind }: Party): string {
	return `--party-official: ${color}; --party-cb: ${colorBlind.color}; --party-cb-ink: ${colorBlind.ink}`;
}
