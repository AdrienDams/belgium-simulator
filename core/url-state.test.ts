import { describe, expect, it } from 'vitest';
import type { SeatMap } from './seat-map';
import { decodeShareState, encodeShareState } from './url-state';

const defaults: SeatMap = {
	nva: { nl: 22, fr: 0 },
	'pvda-ptb': { nl: 8, fr: 15 },
	mr: { nl: 0, fr: 13 }
};
const known = new Set(Object.keys(defaults));

describe('share state', () => {
	it('encodes only what differs from the defaults', () => {
		expect(
			encodeShareState({
				coalition: [],
				seats: defaults,
				defaults,
				source: 'calc',
				defaultSource: 'calc',
				pollId: 'ipsos-2026-12-16'
			})
		).toBe('');
	});

	it('round-trips coalition, overrides and source', () => {
		const seats: SeatMap = { ...defaults, 'pvda-ptb': { nl: 6, fr: 17 } };
		const query = encodeShareState({
			coalition: ['nva', 'mr'],
			seats,
			defaults,
			source: 'projection',
			defaultSource: 'calc',
			pollId: 'ipsos-2026-12-16'
		});
		expect(query).toBe('c=nva.mr&src=projection&s=pvda-ptb_6_17&p=ipsos-2026-12-16');
		expect(decodeShareState(query, known)).toEqual({
			coalition: ['nva', 'mr'],
			overrides: { 'pvda-ptb': { nl: 6, fr: 17 } },
			source: 'projection',
			pollId: 'ipsos-2026-12-16'
		});
	});

	it('ignores unknown parties, duplicates and malformed values', () => {
		const state = decodeShareState(
			'?c=nva.zzz.nva&s=zzz_1_1.mr_x_1.nva_9999_0&src=evil&p=<b>',
			known
		);
		expect(state).toEqual({ coalition: ['nva'], overrides: {}, source: null, pollId: null });
	});
});
