import { calculateScore, hasCriticalFailure } from './scoring.js';

describe('hasCriticalFailure', () => {
  const criteria = [
    { id: 'a', textAr: 'سلامة', weight: 1, critical: true },
    { id: 'b', textAr: 'نظافة', weight: 99 },
  ];
  it('flags a failed critical criterion', () => {
    expect(hasCriticalFailure(criteria, [{ criterionAr: 'سلامة', response: 'fail' }])).toBe(true);
  });
  it('ignores failed non-critical criteria', () => {
    expect(hasCriticalFailure(criteria, [{ criterionAr: 'نظافة', response: 'fail' }])).toBe(false);
  });
});

describe('calculateScore', () => {
  it('weights passing criteria', () => {
    expect(calculateScore([{ weight: 3, response: 'pass' }, { weight: 1, response: 'fail' }])).toBe(75);
  });
  it('excludes na from the denominator', () => {
    expect(calculateScore([{ weight: 2, response: 'pass' }, { weight: 98, response: 'na' }])).toBe(100);
  });
  it('rounds to two decimals', () => {
    expect(calculateScore([{ weight: 1, response: 'pass' }, { weight: 2, response: 'fail' }])).toBe(33.33);
  });
  it('returns null when nothing is applicable', () => {
    expect(calculateScore([{ weight: 1, response: 'na' }])).toBeNull();
    expect(calculateScore([])).toBeNull();
  });
});
