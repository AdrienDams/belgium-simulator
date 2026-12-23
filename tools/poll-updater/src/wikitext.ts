/**
 * Reads the Wikipedia polling tables. This is not a general wikitext parser: anything it does not
 * understand makes it throw, so that the updater fails loudly instead of saving wrong data.
 */
import { parties } from '../../../core/data';

export interface Row {
	pollster: string;
	clients: string[];
	fieldwork: DateRange;
	/** Date of the earliest article cited in the row, if any. */
	published: string | undefined;
	/** Shares or seats by party id. Parties shown as a dash are absent. */
	values: Record<string, number>;
}

interface DateRange {
	start: string;
	end: string;
}

const REF = /<ref\b([^>]*?)(?:\/>|>([\s\S]*?)<\/ref>)/g;
/** Cell attributes, such as `style="background:{{party color|PS}};" |`. */
const ATTRIBUTES = /^(\s*[\w-]+="[^"]*")+\s*\|/;

/** Converts a cell to plain text: drops attributes, refs and formatting, and keeps link labels. */
export function plainText(cell: string): string {
	return cell
		.replace(REF, '')
		.replace(ATTRIBUTES, '')
		.replace(/\{\{abbr\|([^|}]*)\|[^}]*\}\}/g, '$1')
		.replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
		.replace(/<br ?\/?>/g, ' ')
		.replace(/'{2,}/g, '')
		.replace(/\s*\/\s*/g, '/')
		.replace(/\s+/g, ' ')
		.trim();
}

/** Reads a share or a seat count. Returns null for a dash, and throws on anything else. */
export function parseNumber(cell: string): number | null {
	const text = plainText(cell);
	if (/^[-–—]?$/.test(text)) return null;
	if (!/^\d+(\.\d+)?%?$/.test(text)) throw new Error(`cannot read "${text}" as a number`);
	return parseFloat(text);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = `(${MONTHS.join('|')})[a-z]*`;
const DATES = new RegExp(`^(?:(\\d+)(?: ${MONTH})?-)?(\\d+) ${MONTH} (\\d{4})$`);

function isoDate(year: number, month: number, day: number): string {
	const date = new Date(Date.UTC(year, month, day));
	if (date.getUTCDate() !== day) throw new Error(`no such date: ${year}-${month + 1}-${day}`);
	return date.toISOString().slice(0, 10);
}

/**
 * Reads `{{opdrts|8|15|Sep|2026|year}}`, "12-16 Dec 2026", "28 Nov – 3 Dec 2026" or
 * "16 December 2026". Returns null for any other format.
 */
export function parseDates(cell: string): DateRange | null {
	const text = plainText(cell)
		.replace(/^\{\{opdrts\|(\d*)\|(\d+)\|(\w+)\|(\d+)\|.*\}\}$/, '$1-$2 $3 $4')
		.replace(/\s*[-–]\s*/, '-')
		.replace(/^-/, '');
	const match = DATES.exec(text);
	if (!match) return null;
	const [startDay, endDay, year] = [match[1], match[3], match[5]].map(Number);
	const endMonth = MONTHS.indexOf(match[4]!);
	const end = isoDate(year!, endMonth, endDay!);
	if (!startDay) return { start: end, end };

	// "27-3 Jun" starts in May, and "28 Dec – 3 Jan 2027" starts in 2026.
	let startMonth = startDay > endDay! ? endMonth - 1 : endMonth;
	if (match[2]) startMonth = MONTHS.indexOf(match[2]);
	const startYear = startMonth > endMonth ? year! - 1 : year!;
	return { start: isoDate(startYear, startMonth, startDay), end };
}

/** The publication date in a `{{Cite web}}` template, if it has one in a known format. */
function citationDate(citation: string): string | undefined {
	const field = (name: string) =>
		new RegExp(`\\|\\s*${name}\\s*=([^|}]*)`).exec(citation)?.[1]?.trim();
	const date = field('publication-date') || field('date') || '';
	return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : parseDates(date)?.end;
}

function refName(attributes: string): string | undefined {
	return /name="?([^"]*)"?/.exec(attributes)?.[1]?.trim();
}

/** The content of a column: a party id, or a keyword such as "date" or "lead". */
function columnKey(label: string, table: string): string {
	const keyword = /^(date|pollster|client|sample|lead|maj|opp|gov)/i.exec(label)?.[0];
	if (keyword) return keyword.toLowerCase();
	const party = parties.find((p) =>
		p.pollLabels.some((l) => l.toLowerCase() === label.toLowerCase())
	);
	if (party) return party.id;
	throw new Error(
		`unknown column "${label}" in the ${table} table: add it to pollLabels in data/parties.json`
	);
}

/** Reads the polls of the first table in the section with this title. */
export function readTable(wikitext: string, title: string): Row[] {
	const heading = new RegExp(`^=+ *${title} *=+ *$`, 'm');
	const section = wikitext.split(heading)[1]?.split(/^=/m)[0] ?? '';
	const table = /^\{\|([\s\S]*?)^\|\}/m.exec(section)?.[1]?.replace(/^\|\+.*$/m, ''); // no caption
	if (!table) throw new Error(`no table found in a section "${title}"`);

	const columns = [...table.matchAll(/^!(.*)$/gm)]
		.map(([, header]) => plainText(header!))
		.filter((label) => label !== '')
		.map((label) => columnKey(label, title));

	/** Refs can be defined anywhere in the page and reused by name. */
	const namedRefs = new Map<string | undefined, string>();
	for (const [, attributes, content] of wikitext.matchAll(REF)) {
		if (content) namedRefs.set(refName(attributes!), content);
	}

	const rows: Row[] = [];
	for (const source of table.split(/^\|-.*$/m)) {
		const cells = source.replace(REF, '').split(/^\|/m).slice(1);
		// Cells spanning several columns mark events ("X changes its name") or election results.
		if (cells.length === 0 || cells.some((cell) => /^[^|]*\bcolspan=/.test(cell))) continue;

		const text: Record<string, string> = {};
		const values: Row['values'] = {};
		try {
			if (cells.length !== columns.length) {
				throw new Error(`${cells.length} cells for ${columns.length} columns`);
			}
			columns.forEach((column, i) => {
				if (!parties.some((p) => p.id === column)) {
					text[column] = plainText(cells[i]!);
					return;
				}
				const value = parseNumber(cells[i]!);
				// A party can have two columns (PTB and PVDA in Brussels). Rounded to avoid float noise.
				if (value !== null) {
					values[column] = Math.round(((values[column] ?? 0) + value) * 100) / 100;
				}
			});
			const fieldwork = parseDates(text.date ?? '');
			if (!fieldwork) throw new Error(`cannot read the fieldwork dates "${text.date}"`);
			if (!text.pollster) throw new Error('no pollster');

			const published = [...source.matchAll(REF)]
				.map(([, attributes, content]) => content ?? namedRefs.get(refName(attributes!)) ?? '')
				.map(citationDate)
				.filter((date) => date !== undefined)
				.sort()[0];
			const clients = (text.client ?? '').split(',').map((client) => client.trim());
			rows.push({
				pollster: text.pollster,
				clients: clients.filter((client) => client !== ''),
				fieldwork,
				published,
				values
			});
		} catch (error) {
			const row = plainText(cells[0]!);
			throw new Error(`${title} table, row "${row}": ${(error as Error).message}`, {
				cause: error
			});
		}
	}
	return rows;
}
