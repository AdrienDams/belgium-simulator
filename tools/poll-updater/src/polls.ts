import { REGIONS, type Region } from '../../../core/constants';
import type { Party, Source } from '../../../core/schema';
import {
	findTables,
	namedRefs,
	parseCitationDate,
	parseFieldwork,
	parseNumber,
	parseTable,
	parseTemplate,
	plainText,
	refsIn,
	splitSections,
	WikitextError,
	type DateRange
} from './wikitext';

/** Section headings of the tables this tool reads. */
const REGION_SECTIONS: Record<Region, string> = {
	flanders: 'Flanders',
	wallonia: 'Wallonia',
	brussels: 'Brussels'
};
const PROJECTION_SECTION = 'Seat projections';

export interface RowMeta {
	fieldwork: DateRange;
	pollster: string;
	clients: string[];
	sources: Source[];
}

export interface RegionRow extends RowMeta {
	region: Region;
	sampleSize: number | null;
	/** Reported shares by party id; parties shown as "–" are absent. */
	shares: Record<string, number>;
}

export interface ProjectionRow extends RowMeta {
	seats: Record<string, number>;
}

export interface PollingPage {
	regions: Record<Region, RegionRow[]>;
	projections: ProjectionRow[];
}

type Column =
	{ kind: 'date' | 'pollster' | 'client' | 'sample' | 'ignore' } | { kind: 'party'; id: string };

const META: Array<[RegExp, Column['kind']]> = [
	[/^date/i, 'date'],
	[/^pollster/i, 'pollster'],
	[/^client/i, 'client'],
	[/^sample/i, 'sample'],
	[/^(lead|maj\.?|opp\.?|gov\.?)$/i, 'ignore']
];

function columns(headers: string[], parties: readonly Party[], table: string): Column[] {
	const byLabel = new Map<string, string>();
	for (const party of parties) {
		for (const label of party.pollLabels) byLabel.set(label.toLowerCase(), party.id);
	}
	return headers.map((header) => {
		const label = plainText(header);
		for (const [pattern, kind] of META) if (pattern.test(label)) return { kind } as Column;
		const id = byLabel.get(label.toLowerCase());
		if (!id) {
			throw new WikitextError(
				`unknown column "${label}" in the ${table} table: add it to pollLabels in data/parties.json`
			);
		}
		return { kind: 'party', id };
	});
}

function citation(content: string): Source | null {
	const template = parseTemplate(content.trim());
	if (!template || !template.name.startsWith('cite')) return null;
	const url = template.named.url;
	if (!url || !/^https?:\/\//.test(url)) return null;
	const title = template.named.title ? plainText(template.named.title) : undefined;
	const publisher =
		template.named.publisher ||
		template.named.website ||
		template.named.work ||
		template.named.newspaper ||
		undefined;
	const date =
		parseCitationDate(template.named['publication-date']) ?? parseCitationDate(template.named.date);
	return {
		url,
		...(title ? { title } : {}),
		...(publisher ? { publisher: plainText(publisher) } : {}),
		...(date ? { date } : {})
	};
}

function sources(cells: readonly string[], refs: Map<string, string>): Source[] {
	const found: Source[] = [];
	for (const cell of cells) {
		for (const use of refsIn(cell)) {
			const content = use.content ?? (use.name ? refs.get(use.name) : undefined);
			const source = content ? citation(content) : null;
			if (source && !found.some((s) => s.url === source.url)) found.push(source);
		}
	}
	return found;
}

function clients(cell: string): string[] {
	return plainText(cell)
		.split(',')
		.map((c) => c.trim())
		.filter(Boolean);
}

function section(wikitext: string, title: string): string {
	const match = splitSections(wikitext).find(
		(s) => s.title.trim().toLowerCase() === title.toLowerCase()
	);
	if (!match) throw new WikitextError(`section "${title}" not found`);
	const [table] = findTables(match.body);
	if (!table) throw new WikitextError(`no table in section "${title}"`);
	return table;
}

function readRows(
	tableSource: string,
	label: string,
	parties: readonly Party[],
	refs: Map<string, string>
): Array<{ meta: RowMeta; sample: number | null; values: Record<string, number> }> {
	const table = parseTable(tableSource);
	const cols = columns(table.headers, parties, label);
	const rows = [];
	for (const row of table.rows) {
		if (row.every((c) => !c.text.trim())) continue;
		// Cells spanning several columns mark events ("X changes its name") or election results.
		if (row.some((c) => c.colspan > 1)) continue;
		const cells = row.map((c) => c.text);
		if (cells.length !== cols.length) {
			throw new WikitextError(
				`${label} table: a row has ${cells.length} cells but there are ${cols.length} columns (${plainText(cells[0] ?? '')})`
			);
		}
		let fieldwork: DateRange | null = null;
		let pollster = '';
		let clientList: string[] = [];
		let sample: number | null = null;
		const values: Record<string, number> = {};
		const context = () => `${label} table, row "${plainText(cells[0] ?? '')}"`;
		cells.forEach((cell, i) => {
			const col = cols[i];
			if (!col) return;
			switch (col.kind) {
				case 'date':
					fieldwork = parseFieldwork(cell);
					break;
				case 'pollster':
					pollster = plainText(cell);
					break;
				case 'client':
					clientList = clients(cell);
					break;
				case 'sample':
					sample = parseNumber(cell, context());
					break;
				case 'party': {
					const value = parseNumber(cell, `${context()}, column ${col.id}`);
					if (value !== null) values[col.id] = (values[col.id] ?? 0) + value;
					break;
				}
			}
		});
		if (!fieldwork) throw new WikitextError(`${context()}: no fieldwork date`);
		if (!pollster) throw new WikitextError(`${context()}: no pollster`);
		rows.push({
			meta: { fieldwork, pollster, clients: clientList, sources: sources(cells, refs) },
			sample,
			values
		});
	}
	return rows;
}

/** Reads the three regional tables and the seat-projection table. */
export function parsePollingPage(wikitext: string, parties: readonly Party[]): PollingPage {
	const refs = namedRefs(wikitext);
	const regions = {} as Record<Region, RegionRow[]>;
	for (const region of REGIONS) {
		const title = REGION_SECTIONS[region];
		regions[region] = readRows(section(wikitext, title), title, parties, refs).map((row) => {
			// Round to avoid float noise from summing columns (e.g. PTB + PVDA in Brussels).
			const shares: Record<string, number> = {};
			for (const [id, value] of Object.entries(row.values))
				shares[id] = Math.round(value * 100) / 100;
			return { ...row.meta, region, sampleSize: row.sample, shares };
		});
	}
	const projections = readRows(
		section(wikitext, PROJECTION_SECTION),
		PROJECTION_SECTION,
		parties,
		refs
	).map((row) => ({ ...row.meta, seats: row.values }));
	return { regions, projections };
}
