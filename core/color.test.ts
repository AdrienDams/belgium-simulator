import { describe, expect, it } from 'vitest';
import { contrastRatio, inkOn } from './color';

describe('contrastRatio', () => {
	it('spans 1 to 21', () => {
		expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
		expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21);
	});
});

describe('inkOn', () => {
	it('picks the text colour with more contrast', () => {
		expect(inkOn('#0072B2')).toBe('#FFFFFF');
		expect(inkOn('#F0E442')).toBe('#000000');
		expect(inkOn('#D55E00')).toBe('#000000');
	});
});
