import { describe, expect, it } from 'vitest';
import { seatMapFromProjection } from './projection';
import { emptySeatMap, totalSeats } from './seat-map';
import { parties } from './test-fixtures';

const projection = {
	nva: 22,
	vb: 26,
	mr: 13,
	ps: 19,
	'pvda-ptb': 23,
	le: 11,
	vooruit: 12,
	cdv: 12,
	anders: 3,
	groen: 4,
	ecolo: 4,
	defi: 1,
	others: 0
};

describe('seatMapFromProjection', () => {
	it('puts single-group parties in their group and keeps the total', () => {
		const map = seatMapFromProjection(projection, parties, emptySeatMap(parties.map((p) => p.id)));
		expect(map.nva).toEqual({ nl: 22, fr: 0 });
		expect(map.mr).toEqual({ nl: 0, fr: 13 });
		expect(totalSeats(map)).toBe(150);
	});

	it('splits bilingual parties like the reference calculation', () => {
		const reference = emptySeatMap(parties.map((p) => p.id));
		reference['pvda-ptb'] = { nl: 8, fr: 12 };
		expect(seatMapFromProjection(projection, parties, reference)['pvda-ptb']).toEqual({
			nl: 9,
			fr: 14
		});
	});

	it('falls back to the Brussels group when the reference gives no seats', () => {
		const reference = emptySeatMap(parties.map((p) => p.id));
		expect(seatMapFromProjection(projection, parties, reference)['pvda-ptb']).toEqual({
			nl: 0,
			fr: 23
		});
	});
});
