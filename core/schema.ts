/** The shape of the files in `data/`, checked when the site is built and when the poll is updated. */
import { z } from 'zod';
import { LANGUAGE_GROUPS, REGIONS } from './constants';

const text = z.string().trim().min(1);
const id = z.string().regex(/^[a-z0-9-]+$/);
const color = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
const isoDate = z.iso.date();
const localized = z.strictObject({ en: text, fr: text, nl: text, de: text });
const languageGroup = z.enum(LANGUAGE_GROUPS);
/** Numbers keyed by party id. */
const byParty = z.record(id, z.number().nonnegative());
const countsByParty = z.record(id, z.int().nonnegative());

/** Parties are listed from left to right in the chamber. */
export const PartiesSchema = z.array(
	z.strictObject({
		id,
		short: localized,
		name: localized,
		/** The party's official colour, used as is, also behind white text. */
		color,
		/** Colour of the text on it, when not white. */
		ink: color.optional(),
		/** Where the colour comes from. Only "Others", which has no official colour, has no URL. */
		colorSource: z.strictObject({
			url: z.url().optional(),
			note: text,
			retrieved: isoDate.optional()
		}),
		/**
		 * Colour in the colour-blind mode (Okabe-Ito palette) and the text colour that reads on it.
		 * There are fewer colours than parties: the second party with a colour is hatched.
		 */
		colorBlind: z.strictObject({ color, ink: color, hatched: z.boolean() }),
		/** Language groups this party can have members in. */
		groups: z.array(languageGroup).min(1),
		/** Group joined by this party's members elected in Brussels. */
		brusselsGroup: languageGroup,
		/** Column labels used for this party in the Wikipedia polling tables. */
		pollLabels: z.array(text).min(1),
		logo: z
			.strictObject({
				/** Path inside `static/`. */
				file: text,
				source: z.url(),
				author: text,
				license: text,
				licenseUrl: z.url().optional(),
				note: text,
				retrieved: isoDate
			})
			.nullable(),
		logoNote: text.optional()
	})
);

/** The official 2024 result: votes and seats per party in each constituency. */
export const BaselineSchema = z.strictObject({
	election: isoDate,
	assembly: z.literal('chamber'),
	source: z.strictObject({
		publisher: text,
		page: z.url(),
		file: z.url(),
		sha256: text,
		retrieved: isoDate,
		notes: text
	}),
	constituencies: z.record(
		id,
		z.strictObject({ region: z.enum(REGIONS), votes: countsByParty, seats: countsByParty })
	)
});

export const PresetsSchema = z.array(
	z.strictObject({ id, parties: z.array(id).min(1), name: localized })
);

export const PollSchema = z.strictObject({
	id,
	pollster: text,
	clients: z.array(text),
	fieldwork: z.strictObject({ start: isoDate, end: isoDate }),
	/** Date of the earliest article Wikipedia cites; null when it gives none. */
	published: isoDate.nullable(),
	/** Vote shares in percent. Parties the pollster did not report are absent. */
	shares: z.strictObject({ flanders: byParty, wallonia: byParty, brussels: byParty }),
	/** The pollster's own seat projection, if any. */
	projection: z.strictObject({ published: isoDate, seats: countsByParty }).nullable(),
	/** The page revision the poll was read from. */
	wikipedia: z.url()
});

export type Party = z.infer<typeof PartiesSchema>[number];
export type Preset = z.infer<typeof PresetsSchema>[number];
export type Poll = z.infer<typeof PollSchema>;
export type Localized = Party['name'];
