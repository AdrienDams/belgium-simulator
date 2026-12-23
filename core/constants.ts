/** Seats in the Belgian Chamber of Representatives (Constitution, art. 63). */
export const CHAMBER_SEATS = 150;

/** An absolute majority of the full Chamber. */
export const MAJORITY = 76;

/** Id of the "other parties" bucket. It is not a real list, so it cannot win calculated seats. */
export const OTHERS = 'others';

export const REGIONS = ['flanders', 'wallonia', 'brussels'] as const;
export type Region = (typeof REGIONS)[number];

export const LANGUAGE_GROUPS = ['nl', 'fr'] as const;
export type LanguageGroup = (typeof LANGUAGE_GROUPS)[number];
