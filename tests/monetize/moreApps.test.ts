import { chooseApps, isInVietnam } from '../../src/monetize/moreApps';

const app = {
  id: 'com.x.draw', name: { en: 'Draw', vi: 'Vẽ' }, icon: 'https://tannn92.github.io/icons/draw.png',
  ios: 'https://apps.apple.com/app/id123', android: 'https://play.google.com/store/apps/details?id=com.x.draw',
};
const here = { platform: 'ios', self: 'com.x.cube', vietnam: false, language: 'en' } as const;

test('chọn đúng store và ngôn ngữ', () => {
  expect(chooseApps({ apps: [app] }, here)).toEqual([{ name: 'Draw', icon: app.icon, link: app.ios }]);
  expect(chooseApps({ apps: [app] }, { ...here, platform: 'android', language: 'vi' })).toEqual([
    { name: 'Vẽ', icon: app.icon, link: app.android },
  ]);
});
test('bỏ chính app này, app chưa có trên store này, và game ở Việt Nam', () => {
  expect(chooseApps({ apps: [{ ...app, id: here.self }] }, here)).toEqual([]);
  expect(chooseApps({ apps: [{ ...app, ios: undefined }] }, here)).toEqual([]);
  const game = { ...app, game: true };
  expect(chooseApps({ apps: [game] }, here)).toHaveLength(1);
  expect(chooseApps({ apps: [game] }, { ...here, vietnam: true })).toEqual([]);
});
test.each([
  null, [], {}, { apps: 'x' }, { apps: [null, 1, {}] },
  { apps: [{ ...app, ios: 'https://evil.example/apps.apple.com' }] },
  { apps: [{ ...app, ios: 'javascript:alert(1)' }] },
  { apps: [{ ...app, icon: 'http://tannn92.github.io/a.png' }] },
  { apps: [{ ...app, icon: 'https://evil.example/a.png' }] },
  { apps: [{ ...app, name: { vi: 'Vẽ' } }] },
])('dữ liệu hỏng hoặc link lạ thì bỏ qua: %#', (data) => {
  expect(chooseApps(data, here)).toEqual([]);
});
test('nhận ra Việt Nam qua múi giờ hoặc vùng của máy', () => {
  expect(isInVietnam('Asia/Ho_Chi_Minh', ['en-US'])).toBe(true);
  expect(isInVietnam('Asia/Saigon', [])).toBe(true);
  expect(isInVietnam('America/New_York', ['en-US', 'vi-VN'])).toBe(true);
  expect(isInVietnam('America/New_York', ['en-US'])).toBe(false);
});
