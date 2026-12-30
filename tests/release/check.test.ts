import { releaseProblems } from '../../scripts/check-release.mjs';

const real = 'ca-app-pub-1234567890123456';
const good = { bundle: `x "${real}/111" "${real}/222"`, nativeConfig: `${real}~333`, platform: 'ios' as const };

test('mã thật thì cho phát hành', () => expect(releaseProblems(good)).toEqual([]));
test('còn mã quảng cáo thử hoặc mã app thử thì chặn', () => {
  const trial = 'ca-app-pub-3940256099942544';
  expect(releaseProblems({ ...good, bundle: `"${trial}/2934735716"` })).toHaveLength(1);
  expect(releaseProblems({ ...good, nativeConfig: `${trial}~1458002511` })).toHaveLength(1);
});
test('mã thử của Android không chặn bản iOS, và ngược lại', () => {
  const bundle = good.bundle + '"ca-app-pub-3940256099942544/6300978111"';
  expect(releaseProblems({ ...good, bundle })).toEqual([]);
  expect(releaseProblems({ ...good, bundle, platform: 'android' })).toHaveLength(1);
});
test('thiếu mã hoặc lẫn hai tài khoản thì chặn', () => {
  expect(releaseProblems({ ...good, bundle: '' })).toHaveLength(1);
  expect(releaseProblems({ ...good, nativeConfig: 'ca-app-pub-9999999999999999~1' })).toHaveLength(1);
});
test('iOS: chỉ xét mã của cấu hình Release, bỏ qua Debug', () => {
  const block = (id: string, name: string) => `/* ${name} */ = {\n buildSettings = {\n ADMOB_APP_ID = "${id}";\n };\n name = ${name};\n};\n`;
  const trial = 'ca-app-pub-3940256099942544~1458002511';
  const pbx = (debug: string, release: string) => block(debug, 'Debug') + block(release, 'Release');
  expect(releaseProblems({ ...good, nativeConfig: pbx(trial, `${real}~333`) })).toEqual([]);
  expect(releaseProblems({ ...good, nativeConfig: pbx(`${real}~333`, trial) })).toHaveLength(1);
});
