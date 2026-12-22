import { z } from 'zod';
import { CHAMBER_SEATS, LANGUAGE_GROUPS, REGIONS } from './constants';
import { LOCALES, type Locale } from './locales';
import { COLOR_BLIND_COLORS } from './palette';

const text = z.string().trim().min(1);
const id = z.string().regex(/^[a-z][a-z0-9-]*$/, 'ids are lower-case kebab-case');
const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'colours are #RRGGBB');
const isoDate = z.iso.date();

/** A string in every supported language. */
function localized() {
	const shape = {} as Record<Locale, typeof text>;
	for (const locale of LOCALES) shape[locale] = text;
	return z.strictObject(shape);
}
export const LocalizedSchema = localized();

export const RegionSchema = z.enum(REGIONS);
export const LanguageGroupSchema = z.enum(LANGUAGE_GROUPS);

export const LogoSchema = z.strictObject({
	/** Path inside `static/`. */
	file: z.string().regex(/^logos\/[a-z0-9-]+\.(svg|png)$/),
	source: z.url(),
	author: text,
	license: text,
	licenseUrl: z.url().optional(),
	note: text,
	retrieved: isoDate
});

/** Where a party's official colour comes from. Only "Others", which has none, omits the URL. */
export const ColorSourceSchema = z.strictObject({
	url: z.url().optional(),
	note: text,
	retrieved: isoDate.optional()
});

/** The party's colour in the colour-blind palette (`core/palette.ts`). */
export const ColorBlindSchema = z.strictObject({
	color: z.enum(COLOR_BLIND_COLORS),
	/** Hatched in the chamber and the seat bar, to tell it from the other party with this colour. */
	hatched: z.boolean()
});

export const PartySchema = z.strictObject({
	id,
	short: LocalizedSchema,
	name: LocalizedSchema,
	/** The party's official colour, used as is, also behind white text (see `colorSource`). */
	color: hexColor,
	colorSource: ColorSourceSchema,
	colorBlind: ColorBlindSchema,
	/** Language groups this party can have members in. */
	groups: z.array(LanguageGroupSchema).min(1).max(2),
	/** Group joined by this party's members elected in Brussels. */
	brusselsGroup: LanguageGroupSchema,
	/** Left-to-right position in the chamber diagram and lists. */
	order: z.int().positive(),
	/** Marks the residual "other parties" bucket. */
	isOthers: z.literal(true).optional(),
	/** Column labels used for this party in the Wikipedia polling tables. */
	pollLabels: z.array(text).min(1),
	logo: LogoSchema.nullable(),
	logoNote: text.optional()
});

export const PartiesSchema = z.array(PartySchema).superRefine((parties, ctx) => {
	const issue = (message: string) => ctx.addIssue({ code: 'custom', message });
	const ids = new Set<string>();
	const orders = new Set<number>();
	const labels = new Map<string, string>();
	for (const party of parties) {
		if (ids.has(party.id)) issue(`duplicate party id "${party.id}"`);
		ids.add(party.id);
		if (orders.has(party.order)) issue(`duplicate order ${party.order}`);
		orders.add(party.order);
		if (!party.groups.includes(party.brusselsGroup)) {
			issue(`${party.id}: brusselsGroup must be one of its groups`);
		}
		for (const label of party.pollLabels) {
			const key = label.toLowerCase();
			const owner = labels.get(key);
			if (owner) issue(`poll label "${label}" is used by both ${owner} and ${party.id}`);
			labels.set(key, party.id);
		}
	}
	if (parties.filter((p) => p.isOthers).length !== 1) {
		issue('exactly one party must be marked isOthers');
	}
});

export const ConstituencySchema = z.strictObject({
	id,
	region: RegionSchema,
	seats: z.int().positive(),
	name: LocalizedSchema
});

export const ConstituenciesSchema = z.array(ConstituencySchema).superRefine((list, ctx) => {
	const total = list.reduce((sum, c) => sum + c.seats, 0);
	if (total !== CHAMBER_SEATS) {
		ctx.addIssue({
			code: 'custom',
			message: `constituency seats add up to ${total}, not ${CHAMBER_SEATS}`
		});
	}
	if (new Set(list.map((c) => c.id)).size !== list.length) {
		ctx.addIssue({ code: 'custom', message: 'duplicate constituency id' });
	}
});

export const BaselineSchema = z.strictObject({
	election: isoDate,
	assembly: z.literal('chamber'),
	source: z.strictObject({
		publisher: text,
		page: z.url(),
		file: z.url(),
		sha256: z.string().regex(/^[0-9a-f]{64}$/),
		retrieved: isoDate,
		notes: text
	}),
	constituencies: z.record(
		id,
		z.strictObject({
			votes: z.record(id, z.int().nonnegative()),
			seats: z.record(id, z.int().positive())
		})
	)
});

export const PresetSchema = z.strictObject({
	id,
	parties: z.array(id).min(1),
	name: LocalizedSchema
});
export const PresetsSchema = z.array(PresetSchema);

export const ExclusionSchema = z.strictObject({
	parties: z.tuple([id, id]),
	kind: z.enum(['cordon-sanitaire', 'stated-refusal']),
	note: LocalizedSchema.optional(),
	source: z.url().optional()
});
export const ExclusionsSchema = z.array(ExclusionSchema);

export const SourceSchema = z.strictObject({
	url: z.url(),
	title: text.optional(),
	publisher: text.optional(),
	date: isoDate.optional()
});

/** How a publication date was established: from a cited article, or the fieldwork end date as a fallback. */
export const DateBasisSchema = z.enum(['article', 'fieldwork-end']);

export const RegionPollSchema = z.strictObject({
	sampleSize: z.int().positive().nullable(),
	/** Vote share in percent, keyed by party id. Parties the pollster did not report are absent. */
	shares: z.record(id, z.number().min(0).max(100)),
	sources: z.array(SourceSchema)
});

export const ProjectionSchema = z.strictObject({
	seats: z.record(id, z.int().nonnegative()),
	published: z.strictObject({ date: isoDate, basis: DateBasisSchema }),
	sources: z.array(SourceSchema)
});

export const PollSchema = z.strictObject({
	schemaVersion: z.literal(1),
	id: z.string().regex(/^[a-z0-9-]+$/),
	pollster: text,
	clients: z.array(text),
	fieldwork: z.strictObject({ start: isoDate, end: isoDate }),
	published: z.strictObject({ date: isoDate, basis: DateBasisSchema }),
	regions: z.strictObject({
		flanders: RegionPollSchema,
		wallonia: RegionPollSchema,
		brussels: RegionPollSchema
	}),
	projection: ProjectionSchema.nullable(),
	wikipedia: z.strictObject({
		title: text,
		revisionId: z.int().positive(),
		url: z.url()
	}),
	retrievedAt: z.iso.datetime()
});

export type Localized = z.infer<typeof LocalizedSchema>;
export type Party = z.infer<typeof PartySchema>;
export type Constituency = z.infer<typeof ConstituencySchema>;
export type Baseline = z.infer<typeof BaselineSchema>;
export type Preset = z.infer<typeof PresetSchema>;
export type Exclusion = z.infer<typeof ExclusionSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type Poll = z.infer<typeof PollSchema>;
