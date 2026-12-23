/**
 * Fetches the Wikipedia polling page and updates data/poll.json with the latest complete poll. On
 * any problem, it exits with an error and leaves the file untouched.
 *
 *   bun run update-poll [--dry-run]
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Poll } from '../../../core/schema';
import { hasChanged, latestPoll, type Page } from './polls';

/** Wikipedia currently redirects this title to the 2029 polling page. */
const PAGE = 'Opinion polling for the next Belgian federal election';
/** Identifies the bot, as Wikimedia's User-Agent policy requires. */
const USER_AGENT = 'belgium-simulator (https://github.com/AdrienDams/belgium-simulator)';
const FILE = join(import.meta.dirname, '../../../data/poll.json');

async function fetchPage(title: string): Promise<Page> {
	const query = new URLSearchParams({
		action: 'parse',
		page: title,
		prop: 'wikitext|revid',
		redirects: '1',
		format: 'json',
		formatversion: '2'
	});
	const response = await fetch(`https://en.wikipedia.org/w/api.php?${query}`, {
		headers: { 'User-Agent': USER_AGENT }
	});
	if (!response.ok) throw new Error(`Wikipedia returned HTTP ${response.status}`);
	const { error, parse } = await response.json();
	if (error) throw new Error(`Wikipedia returned an error: ${error.info}`);
	return { title: parse.title, revisionId: parse.revid, wikitext: parse.wikitext };
}

/** Sets an output of the GitHub Actions step (see .github/workflows/update-poll.yml). */
function setOutput(name: string, value: string): void {
	if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

try {
	const page = await fetchPage(PAGE);
	console.log(`Read "${page.title}" (revision ${page.revisionId}).`);
	const { poll, skipped } = latestPoll(page);
	for (const reason of skipped) console.log(`Skipped a newer poll, ${reason}`);
	console.log(`Latest poll: ${poll.id}, ${poll.projection ? 'with' : 'without'} a projection.`);

	const current: Poll = JSON.parse(readFileSync(FILE, 'utf8'));
	if (!hasChanged(poll, current)) {
		console.log('Already up to date.');
	} else if (process.argv.includes('--dry-run')) {
		console.log('Dry run: nothing written.');
	} else {
		writeFileSync(FILE, JSON.stringify(poll, null, '\t') + '\n');
		console.log('Updated data/poll.json.');
		setOutput('changed', 'true');
		setOutput('poll', poll.id);
	}
} catch (error) {
	const { message } = error as Error;
	console.error(message);
	// Shown as an annotation on the GitHub Actions run; line breaks must be escaped.
	if (process.env.GITHUB_ACTIONS) {
		console.log(`::error title=Poll update failed::${message.replaceAll('\n', '%0A')}`);
	}
	process.exitCode = 1;
}
