// Chặn phát hành khi còn mã quảng cáo thử: `node scripts/check-release.mjs ios|android`
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TRIAL = 'ca-app-pub-3940256099942544';
const TRIAL_UNITS = { ios: ['2934735716', '4411468910'], android: ['6300978111', '1033173712'] };

export function releaseProblems({ bundle, nativeConfig, platform }) {
  const accounts = (text, mark) => [...text.matchAll(new RegExp(`(ca-app-pub-\\d{16})${mark}\\d+`, 'g'))].map((m) => m[1]);
  const units = accounts(bundle, '/');
  // File của Xcode chứa cả Debug lẫn Release; chỉ bản Release được phát hành.
  const debug = /ADMOB_APP_ID = "[^"]*";(?:(?!ADMOB_APP_ID)[\s\S])*?name = Debug;/g;
  const apps = accounts(nativeConfig.replace(debug, ''), '~');
  if (!apps.length) return ['Không thấy mã app AdMob trong cấu hình.'];
  if (TRIAL_UNITS[platform].some((id) => bundle.includes(`${TRIAL}/${id}`))) return ['Bản build còn dùng mã quảng cáo thử.'];
  if (apps.includes(TRIAL)) return ['Cấu hình còn dùng mã app AdMob thử.'];
  const real = units.filter((a) => a !== TRIAL);
  if (!real.length) return ['Không thấy mã quảng cáo trong bản build.'];
  if (new Set([...real, ...apps]).size > 1) return ['Mã quảng cáo và mã app thuộc hai tài khoản khác nhau.'];
  return [];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const config = { ios: 'ios/App/App.xcodeproj/project.pbxproj', android: 'android/app/src/main/res/values/strings.xml' }[process.argv[2]];
  if (!config) throw new Error('Cần ghi ios hoặc android');
  const bundle = readdirSync('dist-native/assets').filter((f) => f.endsWith('.js'))
    .map((f) => readFileSync(`dist-native/assets/${f}`, 'utf8')).join('\n');
  const problems = releaseProblems({ bundle, nativeConfig: readFileSync(config, 'utf8'), platform: process.argv[2] });
  problems.forEach((p) => console.error('✗ ' + p));
  if (!problems.length) console.log('✓ Mã quảng cáo hợp lệ');
  process.exitCode = problems.length ? 1 : 0;
}
