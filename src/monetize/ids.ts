/** Mã quảng cáo thử của Google. `npm run build:release` thay bằng mã thật trong `release.env`. */
const env = import.meta.env;

export const AD_UNITS = {
  ios: {
    banner: env.VITE_IOS_BANNER ?? 'ca-app-pub-3940256099942544/2934735716',
    interstitial: env.VITE_IOS_INTERSTITIAL ?? 'ca-app-pub-3940256099942544/4411468910',
  },
  android: {
    banner: env.VITE_ANDROID_BANNER ?? 'ca-app-pub-3940256099942544/6300978111',
    interstitial: env.VITE_ANDROID_INTERSTITIAL ?? 'ca-app-pub-3940256099942544/1033173712',
  },
};
