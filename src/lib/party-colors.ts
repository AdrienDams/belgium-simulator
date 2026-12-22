import { inkOn } from '#core/color.ts';
import { COLOR_BLIND_PALETTE } from '#core/palette.ts';
import type { Party } from '#core/schema.ts';

/** A party's colour in the colour-blind palette, and the text colour that reads on it. */
export function colorBlindColors(party: Party): { color: string; ink: string } {
	const color = COLOR_BLIND_PALETTE[party.colorBlind.color];
	return { color, ink: inkOn(color) };
}

/**
 * Inline custom properties for an element with the `party` class (see `src/app.css`). The class
 * turns them into `--party` and `--party-ink`, from the official colours or from the colour-blind
 * palette, depending on the visitor's choice.
 */
export function partyVars(party: Party): string {
	const blind = colorBlindColors(party);
	return `--party-official: ${party.color}; --party-cb: ${blind.color}; --party-cb-ink: ${blind.ink}`;
}
