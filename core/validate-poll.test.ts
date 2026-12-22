import { describe, expect, it } from 'vitest';
import { pollIssues, requiredParties } from './validate-poll';
import { baseline, constituencies, parties, pollFrom2024 } from './test-fixtures';

const context = { parties, constituencies, baseline };

describe('requiredParties', () => {
	it('lists the parties that won a 2024 seat in the region', () => {
		expect(requiredParties('brussels', constituencies, baseline)).toEqual([
			'defi',
			'ecolo',
			'le',
			'mr',
			'ps',
			'pvda-ptb'
		]);
		expect(requiredParties('flanders', constituencies, baseline)).toContain('vb');
		expect(requiredParties('wallonia', constituencies, baseline)).not.toContain('defi');
	});
});

describe('pollIssues', () => {
	it('accepts a complete poll', () => {
		expect(pollIssues(pollFrom2024(), context)).toEqual([]);
	});

	it('reports missing required parties and impossible totals', () => {
		const poll = pollFrom2024();
		delete poll.regions.brussels.shares.mr;
		poll.regions.flanders.shares.vb = 60;
		const issues = pollIssues(poll, context);
		expect(issues).toContain('brussels: missing required party "mr"');
		expect(issues.some((i) => i.startsWith('flanders: shares add up to'))).toBe(true);
	});

	it('checks projections and dates', () => {
		const poll = pollFrom2024({
			fieldwork: { start: '2026-12-16', end: '2026-12-12' },
			projection: {
				seats: { nva: 100, zzz: 10 },
				published: { date: '2026-12-18', basis: 'article' },
				sources: []
			}
		});
		const issues = pollIssues(poll, context);
		expect(issues).toContain('projection has 110 seats, not 150');
		expect(issues).toContain('projection: unknown party "zzz"');
		expect(issues.some((i) => i.startsWith('fieldwork starts'))).toBe(true);
	});
});
