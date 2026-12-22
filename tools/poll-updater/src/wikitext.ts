/**
 * Small, purpose-built helpers for the Wikipedia polling tables. This is not a general wikitext
 * parser: anything it does not understand makes it throw, so the updater fails loudly instead of
 * committing wrong data.
 */

export class WikitextError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'WikitextError';
	}
}

export interface Section {
	title: string;
	body: string;
}

/** Splits wikitext into sections at every `== heading ==` line (any level). */
export function splitSections(wikitext: string): Section[] {
	const sections: Section[] = [];
	const heading = /^(={2,6})\s*(.+?)\s*\1\s*$/gm;
	let match: RegExpExecArray | null;
	let current: { title: string; start: number } | null = null;
	while ((match = heading.exec(wikitext))) {
		if (current) {
			sections.push({ title: current.title, body: wikitext.slice(current.start, match.index) });
		}
		current = { title: match[2] ?? '', start: heading.lastIndex };
	}
	if (current) sections.push({ title: current.title, body: wikitext.slice(current.start) });
	return sections;
}

/** Returns the source of every top-level `{| ... |}` table in `text`. */
export function findTables(text: string): string[] {
	const tables: string[] = [];
	const lines = text.split('\n');
	let depth = 0;
	let buffer: string[] = [];
	for (const line of lines) {
		const trimmed = line.trimStart();
		if (trimmed.startsWith('{|')) depth++;
		if (depth > 0) buffer.push(line);
		if (trimmed.startsWith('|}')) {
			depth--;
			if (depth === 0) {
				tables.push(buffer.join('\n'));
				buffer = [];
			}
		}
	}
	if (depth !== 0) throw new WikitextError('unterminated table');
	return tables;
}

/** Splits `text` on `separator` where it is not inside `[[...]]`, `{{...}}` or a `<ref>` tag. */
export function splitTopLevel(text: string, separator: string): string[] {
	const parts: string[] = [];
	let depth = 0;
	let inRef = false;
	let start = 0;
	for (let i = 0; i < text.length; i++) {
		const two = text.slice(i, i + 2);
		if (
			!inRef &&
			/^<ref[\s>]/i.test(text.slice(i, i + 5)) &&
			!/^<ref[^>]*\/>/i.test(text.slice(i))
		) {
			inRef = true;
		} else if (inRef && text.slice(i, i + 6).toLowerCase() === '</ref>') {
			inRef = false;
		}
		if (two === '[[' || two === '{{') {
			depth++;
			i++;
			continue;
		}
		if ((two === ']]' || two === '}}') && depth > 0) {
			depth--;
			i++;
			continue;
		}
		if (depth === 0 && !inRef && text.startsWith(separator, i)) {
			parts.push(text.slice(start, i));
			i += separator.length - 1;
			start = i + 1;
		}
	}
	parts.push(text.slice(start));
	return parts;
}

const ATTRIBUTES = /^\s*(?:[a-zA-Z-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'|]+)\s*)+$/;

/** Splits a table cell into its leading `attr="..." |` block (if any) and its content. */
export function splitCell(cell: string): { attributes: string; content: string } {
	const parts = splitTopLevel(cell, '|');
	if (parts.length >= 2 && ATTRIBUTES.test(parts[0] ?? '')) {
		return { attributes: parts[0] ?? '', content: parts.slice(1).join('|') };
	}
	return { attributes: '', content: cell };
}

export interface TableCell {
	text: string;
	/** Number of columns the cell spans (`colspan`), 1 by default. */
	colspan: number;
}

export interface WikiTable {
	headers: string[];
	rows: TableCell[][];
}

/**
 * Parses a wikitable into header labels (raw) and data rows (raw cell sources, attributes removed).
 * Header cells from every header row are concatenated in order; empty ones (such as the colour
 * strip under the party names) are dropped, which yields one label per data column.
 */
export function parseTable(source: string): WikiTable {
	const headers: string[] = [];
	const rows: TableCell[][] = [];
	let row: TableCell[] | null = null;
	let last: 'header' | 'cell' | null = null;
	const flush = () => {
		if (row && row.length > 0) rows.push(row);
		row = null;
	};
	for (const rawLine of source.split('\n').slice(1)) {
		const line = rawLine.trimEnd();
		const trimmed = line.trimStart();
		if (trimmed.startsWith('|}')) break;
		if (trimmed.startsWith('|+')) continue;
		if (trimmed.startsWith('|-')) {
			flush();
			last = null;
			continue;
		}
		if (trimmed.startsWith('!')) {
			for (const cell of splitTopLevel(trimmed.slice(1), '!!')) {
				const label = splitCell(cell).content.trim();
				if (label) headers.push(label);
			}
			last = 'header';
			continue;
		}
		if (trimmed.startsWith('|')) {
			row ??= [];
			for (const cell of splitTopLevel(trimmed.slice(1), '||')) {
				const { attributes, content } = splitCell(cell);
				const span = /colspan\s*=\s*"?(\d+)/i.exec(attributes);
				row.push({ text: content.trim(), colspan: span ? Number(span[1]) : 1 });
			}
			last = 'cell';
			continue;
		}
		// Continuation of the previous cell on a new line.
		const previous = row?.[row.length - 1];
		if (last === 'cell' && previous) {
			previous.text += `\n${line}`;
		} else if (last === 'header' && headers.length > 0) {
			headers[headers.length - 1] += ` ${trimmed}`;
		}
	}
	flush();
	return { headers, rows };
}

const REF = /<ref\b([^>]*?)\/>|<ref\b([^>]*)>([\s\S]*?)<\/ref>/gi;

export interface RefUse {
	name: string | null;
	/** Inline content when the ref is defined here; null for `<ref name="x" />` reuses. */
	content: string | null;
}

function refName(attributes: string): string | null {
	const match = /name\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/i.exec(attributes);
	return match ? (match[1] ?? match[2] ?? match[3] ?? null) : null;
}

/** Lists the `<ref>` tags used in `text`. */
export function refsIn(text: string): RefUse[] {
	const uses: RefUse[] = [];
	for (const match of text.matchAll(REF)) {
		if (match[1] !== undefined) uses.push({ name: refName(match[1]), content: null });
		else uses.push({ name: refName(match[2] ?? ''), content: match[3] ?? '' });
	}
	return uses;
}

/** Maps every named ref defined anywhere in the page to its content. */
export function namedRefs(wikitext: string): Map<string, string> {
	const map = new Map<string, string>();
	for (const use of refsIn(wikitext)) {
		if (use.name && use.content !== null && use.content.trim()) map.set(use.name, use.content);
	}
	return map;
}

/** Splits `{{name|a|k=v}}` into its name and parameters. Returns null if `text` is not one template. */
export function parseTemplate(
	text: string
): { name: string; positional: string[]; named: Record<string, string> } | null {
	const trimmed = text.trim();
	if (!trimmed.startsWith('{{') || !trimmed.endsWith('}}')) return null;
	const [name = '', ...params] = splitTopLevel(trimmed.slice(2, -2), '|');
	const positional: string[] = [];
	const named: Record<string, string> = {};
	for (const param of params) {
		const eq = param.indexOf('=');
		if (eq > 0 && /^\s*[\w -]+\s*$/.test(param.slice(0, eq))) {
			named[param.slice(0, eq).trim().toLowerCase()] = param.slice(eq + 1).trim();
		} else {
			positional.push(param.trim());
		}
	}
	return { name: name.trim().toLowerCase(), positional, named };
}

/** Converts cell wikitext to plain text: drops refs and formatting, keeps link labels. */
export function plainText(text: string): string {
	return text
		.replace(REF, '')
		.replace(/\{\{\s*abbr\s*\|([^|}]*)\|[^}]*\}\}/gi, '$1')
		.replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
		.replace(/'{2,}/g, '')
		.replace(/<br\s*\/?>/gi, ' ')
		.replace(/<[^>]+>/g, '')
		.replace(/&nbsp;/g, ' ')
		.replace(/\s*\/\s*/g, '/')
		.replace(/\s+/g, ' ')
		.trim();
}

const EMPTY = new Set(['', '-', '–', '—', 'n/a', 'na', '?']);

/** Parses a percentage or count cell. Returns null for empty or dash cells, throws on anything else. */
export function parseNumber(cell: string, context: string): number | null {
	const text = plainText(cell)
		.replace(/%$/, '')
		.replace(/,(?=\d{3}\b)/g, '')
		.trim();
	if (EMPTY.has(text.toLowerCase())) return null;
	if (!/^\d+(?:\.\d+)?$/.test(text)) {
		throw new WikitextError(`${context}: cannot read "${plainText(cell)}" as a number`);
	}
	return Number(text);
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function monthIndex(name: string): number {
	return MONTHS.indexOf(name.trim().slice(0, 3).toLowerCase());
}

function iso(year: number, month: number, day: number): string {
	const date = new Date(Date.UTC(year, month, day));
	if (date.getUTCMonth() !== month || date.getUTCDate() !== day) {
		throw new WikitextError(`invalid date ${year}-${month + 1}-${day}`);
	}
	return date.toISOString().slice(0, 10);
}

/** Start date for a range that ends on endDay/endMonth/endYear and starts on startDay. */
function rangeStart(startDay: number, endDay: number, endMonth: number, endYear: number): string {
	if (startDay <= endDay) return iso(endYear, endMonth, startDay);
	const month = endMonth === 0 ? 11 : endMonth - 1;
	return iso(endMonth === 0 ? endYear - 1 : endYear, month, startDay);
}

export interface DateRange {
	start: string;
	end: string;
}

/**
 * Reads a fieldwork date cell: the `{{opdrts}}` template in its forms
 * (`|1|9|Jun|2026|`, `||23|May|2025|`, `|27|3|Jun|2025|`, `|28|Nov|3|Dec|2026|`) or plain text
 * such as "12-16 Dec 2026", "28 Nov – 3 Dec 2026" or "16 Dec 2026".
 */
export function parseFieldwork(cell: string): DateRange {
	const raw = cell.replace(REF, '').trim();
	const template = parseTemplate(raw);
	if (template && template.name === 'opdrts') {
		const args = template.positional;
		if (monthIndex(args[1] ?? '') >= 0 && monthIndex(args[3] ?? '') >= 0) {
			const [d1, m1, d2, m2, y] = args;
			const year = Number(y);
			const startMonth = monthIndex(m1 ?? '');
			const endMonth = monthIndex(m2 ?? '');
			const startYear = startMonth > endMonth ? year - 1 : year;
			return {
				start: iso(startYear, startMonth, Number(d1)),
				end: iso(year, endMonth, Number(d2))
			};
		}
		const [d1, d2, m, y] = args;
		const endDay = Number(d2);
		const month = monthIndex(m ?? '');
		const year = Number(y);
		if (!endDay || month < 0 || !year) throw new WikitextError(`cannot read date template ${raw}`);
		const end = iso(year, month, endDay);
		return { start: d1 ? rangeStart(Number(d1), endDay, month, year) : end, end };
	}
	const text = plainText(raw).replace(/[–—]/g, '-');
	let match = /^(\d{1,2})\s*-\s*(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})$/.exec(text);
	if (match) {
		const [, d1, d2, m, y] = match;
		const month = monthIndex(m ?? '');
		if (month < 0) throw new WikitextError(`unknown month in "${text}"`);
		return {
			start: rangeStart(Number(d1), Number(d2), month, Number(y)),
			end: iso(Number(y), month, Number(d2))
		};
	}
	match =
		/^(\d{1,2})\s+([A-Za-z]+)\.?(?:\s+(\d{4}))?\s*-\s*(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})$/.exec(
			text
		);
	if (match) {
		const [, d1, m1, y1, d2, m2, y2] = match;
		const endYear = Number(y2);
		const startMonth = monthIndex(m1 ?? '');
		const endMonth = monthIndex(m2 ?? '');
		if (startMonth < 0 || endMonth < 0) throw new WikitextError(`unknown month in "${text}"`);
		const startYear = y1 ? Number(y1) : startMonth > endMonth ? endYear - 1 : endYear;
		return {
			start: iso(startYear, startMonth, Number(d1)),
			end: iso(endYear, endMonth, Number(d2))
		};
	}
	match = /^(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})$/.exec(text);
	if (match) {
		const [, d, m, y] = match;
		const month = monthIndex(m ?? '');
		if (month < 0) throw new WikitextError(`unknown month in "${text}"`);
		const day = iso(Number(y), month, Number(d));
		return { start: day, end: day };
	}
	throw new WikitextError(`cannot read fieldwork dates "${text}"`);
}

/** Reads citation dates such as "18 September 2026", "2026-12-19" or "September 18, 2026". */
export function parseCitationDate(text: string | undefined): string | undefined {
	const value = (text ?? '').trim();
	if (!value) return undefined;
	let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
	if (match) return iso(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
	match = /^(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})$/.exec(value);
	if (match && monthIndex(match[2] ?? '') >= 0) {
		return iso(Number(match[3]), monthIndex(match[2] ?? ''), Number(match[1]));
	}
	match = /^([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(value);
	if (match && monthIndex(match[1] ?? '') >= 0) {
		return iso(Number(match[3]), monthIndex(match[1] ?? ''), Number(match[2]));
	}
	return undefined;
}
