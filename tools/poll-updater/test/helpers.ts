import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { baseline, constituencies, parties } from '../../../core/test-fixtures';
import type { Poll } from '../../../core/schema';
import { computeUpdate } from '../src/update';

export const FIXTURE = readFileSync(
	join(import.meta.dirname, 'fixtures/polling-2029-rev1392667863.wikitext'),
	'utf8'
);

/** Replaces exactly one occurrence of `find`, failing loudly if the fixture changed. */
export function replaceOnce(text: string, find: string, replacement: string): string {
	const first = text.indexOf(find);
	if (first < 0 || text.indexOf(find, first + 1) >= 0) {
		throw new Error(`expected exactly one occurrence of ${JSON.stringify(find)}`);
	}
	return text.slice(0, first) + replacement + text.slice(first + find.length);
}

export function update(wikitext: string, previous: Poll | null = null) {
	return computeUpdate({
		wikitext,
		title: 'Opinion polling for the 2029 Belgian elections',
		revisionId: 1392667863,
		retrievedAt: '2026-12-21T12:00:00.000Z',
		parties,
		constituencies,
		baseline,
		previous
	});
}
