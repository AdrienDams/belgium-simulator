import {
	PollSchema,
	type Baseline,
	type Constituency,
	type Party,
	type Poll
} from '../../../core/schema';
import { pollIssues } from '../../../core/validate-poll';
import { buildPoll, type PageMeta } from './build';
import { parsePollingPage } from './polls';
import { selectLatestComplete, type Rejected } from './select';

export class PollUpdateError extends Error {
	constructor(message: string, issues: string[] = []) {
		super(issues.length > 0 ? `${message}:\n- ${issues.join('\n- ')}` : message);
		this.name = 'PollUpdateError';
	}
}

export interface UpdateInput extends PageMeta {
	wikitext: string;
	parties: readonly Party[];
	constituencies: readonly Constituency[];
	baseline: Baseline;
	/** The poll currently committed, if any. */
	previous: Poll | null;
}

export interface UpdateResult {
	status: 'updated' | 'unchanged';
	poll: Poll;
	skipped: Rejected[];
}

/** Compares two polls, ignoring when and from which page revision they were read. */
function samePollData(a: Poll, b: Poll): boolean {
	const strip = ({ wikipedia, retrievedAt, ...rest }: Poll) => JSON.stringify(rest);
	return strip(a) === strip(b);
}

/**
 * Parses the page, selects the latest complete poll and validates it. Throws `PollUpdateError`
 * (or a parsing error) whenever the result should not be committed.
 */
export function computeUpdate(input: UpdateInput): UpdateResult {
	const page = parsePollingPage(input.wikitext, input.parties);
	const selection = selectLatestComplete(page, input.constituencies, input.baseline);
	const candidate = buildPoll(selection.poll, selection.projection, input.parties, input);

	const parsed = PollSchema.safeParse(candidate);
	if (!parsed.success) {
		throw new PollUpdateError(
			'the poll does not match the schema',
			parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
		);
	}
	const issues = pollIssues(parsed.data, input);
	if (issues.length > 0) throw new PollUpdateError('the poll failed validation', issues);

	const previous = input.previous;
	if (
		previous &&
		previous.id !== parsed.data.id &&
		parsed.data.fieldwork.end < previous.fieldwork.end
	) {
		throw new PollUpdateError(
			`refusing to replace ${previous.id} with the older poll ${parsed.data.id}; check the Wikipedia page history`
		);
	}
	if (previous && samePollData(previous, parsed.data)) {
		return { status: 'unchanged', poll: previous, skipped: selection.skipped };
	}
	return { status: 'updated', poll: parsed.data, skipped: selection.skipped };
}
