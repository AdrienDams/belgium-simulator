import { expect, it } from 'vitest';
import poll from '../data/poll.json';
import { parsePoll, requiredParties } from './validate-poll';

it('requires the parties that won a 2024 seat in the region', () => {
	expect(requiredParties('brussels')).toEqual(['defi', 'ecolo', 'le', 'mr', 'ps', 'pvda-ptb']);
	expect(requiredParties('wallonia')).not.toContain('defi');
});

it('accepts the current poll', () => {
	expect(parsePoll(poll)).toEqual(poll);
});

it('lists everything that is wrong with a poll', () => {
	const { ps, ...brussels } = poll.shares.brussels;
	const wrong = {
		...poll,
		fieldwork: { start: '2026-12-16', end: '2026-12-12' },
		shares: { ...poll.shares, brussels, flanders: { ...poll.shares.flanders, vb: 60 } },
		projection: { published: '2026-12-18', seats: { nva: 100, zzz: 10 } }
	};
	expect(ps).toBeGreaterThan(0);
	expect(() => parsePoll(wrong)).toThrow('fieldwork starts');
	expect(() => parsePoll(wrong)).toThrow('brussels: missing required party "ps"');
	expect(() => parsePoll(wrong)).toThrow('flanders: shares add up to');
	expect(() => parsePoll(wrong)).toThrow('projection: unknown party "zzz"');
	expect(() => parsePoll(wrong)).toThrow('projection has 110 seats, not 150');
	expect(() => parsePoll({ ...poll, published: 'soon' })).toThrow();
});
