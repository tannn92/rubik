import listing from '../../store/listing.json';

const { appStore, googlePlay } = listing;
const PRICE = /\bfree\b|miễn phí|\bno ads\b/i;

test.each(Object.entries(appStore))('App Store %s: đúng giới hạn độ dài', (_, l) => {
  expect(l.name.length).toBeLessThanOrEqual(30);
  expect(l.subtitle.length).toBeLessThanOrEqual(30);
  expect(Buffer.byteLength(l.keywords)).toBeLessThanOrEqual(l === appStore.vi ? 200 : 100);
  expect(l.keywords.length).toBeLessThanOrEqual(100);
  expect(l.description.length).toBeLessThanOrEqual(4000);
});
test('tên, phụ đề, từ khóa và mô tả ngắn không có giá hay nhãn hiệu', () => {
  const texts = [
    ...Object.values(appStore).flatMap((l) => [l.name, l.subtitle, l.keywords]),
    ...Object.values(googlePlay).flatMap((l) => [l.title, l.short]),
  ];
  for (const s of texts) {
    expect(s).not.toMatch(PRICE);
    expect(s).not.toMatch(/rubi[kc]/i);
  }
});
test.each(Object.entries(googlePlay))('Google Play %s: đúng giới hạn độ dài', (_, l) => {
  expect(l.title.length).toBeLessThanOrEqual(30);
  expect(l.short.length).toBeLessThanOrEqual(80);
});
