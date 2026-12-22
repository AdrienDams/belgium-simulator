/** Seats in the Belgian Chamber of Representatives (Constitution, art. 63). */
export const CHAMBER_SEATS = 150;

/** An absolute majority of the full Chamber. */
export const MAJORITY = 76;

/** Electoral threshold applied in each constituency (5 % of valid votes). */
export const THRESHOLD = 0.05;

export const REGIONS = ['flanders', 'wallonia', 'brussels'] as const;
export type Region = (typeof REGIONS)[number];

export const LANGUAGE_GROUPS = ['nl', 'fr'] as const;
export type LanguageGroup = (typeof LANGUAGE_GROUPS)[number];

/**
 * Members elected in Flemish constituencies sit in the Dutch-speaking group and those elected in
 * Walloon constituencies in the French-speaking group. Brussels members choose; see `Party.brusselsGroup`.
 */
export const REGION_GROUP: Record<Region, LanguageGroup | null> = {
	flanders: 'nl',
	wallonia: 'fr',
	brussels: null
};
