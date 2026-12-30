import { ageGroup, adPolicy } from '../../src/monetize/age';

test.each([
  [2026, 2026, 'child'],
  [2013, 2026, 'child'], // có thể mới 12 tuổi
  [2012, 2026, 'teen'],
  [2008, 2026, 'teen'], // có thể mới 17 tuổi
  [2007, 2026, 'adult'],
  [1926, 2026, 'adult'],
] as const)('sinh năm %i, năm nay %i: %s', (birth, now, group) => {
  expect(ageGroup(birth, now)).toBe(group);
});

test('chỉ người lớn được hỏi đồng ý và nhận quảng cáo cá nhân hóa', () => {
  expect(adPolicy('adult')).toEqual({ ask: true, npa: false, init: { maxAdContentRating: 'General' } });
  expect(adPolicy('teen')).toEqual({
    ask: false, npa: true, init: { maxAdContentRating: 'General', tagForUnderAgeOfConsent: true },
  });
  const child = { ask: false, npa: true, init: { maxAdContentRating: 'General', tagForChildDirectedTreatment: true } };
  expect(adPolicy('child')).toEqual(child);
  expect(adPolicy(null)).toEqual(child);
});
