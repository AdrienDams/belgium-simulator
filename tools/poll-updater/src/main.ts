/**
 * Poll updater CLI. Fetches the Wikipedia polling page, selects the latest complete poll,
 * validates it and writes data/poll.json. Exits with code 1, leaving the file untouched, on any
 * parsing or validation problem.
 *
 *   bun tools/poll-updater/src/main.ts [--fixture page.wikitext] [--dry-run]
 */
import { appendFile, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { format, resolveConfig } from 'prettier';
import {
	BaselineSchema,
	ConstituenciesSchema,
	PartiesSchema,
	PollSchema,
	type Poll
} from '../../../core/schema';
import { fetchPage, PAGE, type FetchedPage } from './fetch';
import { computeUpdate } from './update';

const root = resolve(import.meta.dirname, '../../..');
const out = join(root, 'data/poll.json');

function parseArgs(argv: string[]): { fixture: string | null; dryRun: boolean } {
	const options = { fixture: null as string | null, dryRun: false };
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === '--dry-run') options.dryRun = true;
		else if (arg === '--fixture' && argv[i + 1]) options.fixture = resolve(argv[++i] ?? '');
		else throw new Error(`unknown argument ${arg}`);
	}
	return options;
}

async function readJson(path: string): Promise<unknown> {
	return JSON.parse(await readFile(path, 'utf8'));
}

async function readPrevious(path: string): Promise<Poll | null> {
	try {
		const parsed = PollSchema.safeParse(await readJson(path));
		if (parsed.success) return parsed.data;
		console.warn(`warning: ${path} does not match the schema and will be replaced`);
	} catch {
		// No previous file.
	}
	return null;
}

async function writeAtomically(path: string, poll: Poll): Promise<void> {
	const config = (await resolveConfig(path)) ?? {};
	const json = await format(JSON.stringify(poll), { ...config, filepath: path });
	const temporary = join(dirname(path), `.${Date.now()}.poll.json.tmp`);
	await writeFile(temporary, json, 'utf8');
	await rename(temporary, path);
}

async function githubOutput(name: string, value: string): Promise<void> {
	if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function githubSummary(markdown: string): Promise<void> {
	if (process.env.GITHUB_STEP_SUMMARY)
		await appendFile(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
}

function describe(poll: Poll): string {
	const projection = poll.projection ? 'with seat projection' : 'no seat projection';
	return `${poll.pollster} (${poll.clients.join(', ')}), fieldwork ${poll.fieldwork.start} to ${poll.fieldwork.end}, published ${poll.published.date} [${poll.published.basis}], ${projection}`;
}

async function main(): Promise<void> {
	const options = parseArgs(process.argv.slice(2));
	const parties = PartiesSchema.parse(await readJson(join(root, 'data/parties.json')));
	const constituencies = ConstituenciesSchema.parse(
		await readJson(join(root, 'data/constituencies.json'))
	);
	const baseline = BaselineSchema.parse(await readJson(join(root, 'data/baseline-2024.json')));
	const previous = await readPrevious(out);

	const page: FetchedPage = options.fixture
		? {
				title: 'Opinion polling for the 2029 Belgian elections',
				revisionId: Number(/rev(\d+)/.exec(options.fixture)?.[1] ?? 1),
				wikitext: await readFile(options.fixture, 'utf8')
			}
		: await fetchPage(PAGE);
	console.log(`Read "${page.title}" (revision ${page.revisionId}).`);

	const result = computeUpdate({
		...page,
		retrievedAt: new Date().toISOString(),
		parties,
		constituencies,
		baseline,
		previous
	});
	for (const skipped of result.skipped) {
		console.log(`Skipped newer poll ${skipped.key}: ${skipped.reasons.join('; ')}`);
	}
	console.log(`Selected: ${describe(result.poll)}`);

	if (result.status === 'unchanged') {
		console.log('Already up to date; nothing written.');
		await githubOutput('changed', 'false');
		await githubSummary(`### Poll update\nNo change: ${describe(result.poll)}`);
		return;
	}
	if (options.dryRun) {
		console.log('Dry run: the poll would be updated, nothing written.');
		await githubOutput('changed', 'false');
		return;
	}
	await writeAtomically(out, result.poll);
	console.log(`Wrote ${out}.`);
	await githubOutput('changed', 'true');
	await githubOutput('poll', result.poll.id);
	await githubSummary(`### Poll update\nUpdated to ${describe(result.poll)}`);
}

main().catch(async (error: unknown) => {
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	if (process.env.GITHUB_ACTIONS) {
		const escaped = message.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
		console.log(`::error title=Poll update failed::${escaped}`);
		await githubSummary(`### Poll update failed\n\`\`\`\n${message}\n\`\`\``);
	}
	process.exitCode = 1;
});
