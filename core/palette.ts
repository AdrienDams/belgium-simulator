/**
 * The colour-blind palette: the eight colours of Okabe and Ito's "Color Universal Design" (2008),
 * chosen to stay distinct with every common colour-vision deficiency. Its black is left out
 * because it disappears on the dark page. "grey" is not part of the set: it is reserved for the
 * "Others" bucket, which is not a party.
 *
 * There are fewer colours than parties, so some colours are used twice. The second party with a
 * colour is hatched in the chamber and the seat bar (`hatched` in `data/parties.json`).
 */
export const COLOR_BLIND_PALETTE = {
	orange: '#E69F00',
	skyBlue: '#56B4E9',
	bluishGreen: '#009E73',
	yellow: '#F0E442',
	blue: '#0072B2',
	vermillion: '#D55E00',
	reddishPurple: '#CC79A7',
	grey: '#A0A0A0'
} as const;

export type ColorBlindColor = keyof typeof COLOR_BLIND_PALETTE;

export const COLOR_BLIND_COLORS = Object.keys(COLOR_BLIND_PALETTE) as [
	ColorBlindColor,
	...ColorBlindColor[]
];
