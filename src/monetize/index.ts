import { AdMob } from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';
import { language } from '../i18n';
import { BANNER_SIZE_EVENT, createAds, type Ads } from './ads';
import type { AgeGroup } from './age';
import { AD_UNITS } from './ids';
import { fetchApps, isInVietnam, type OtherApp } from './moreApps';

export interface Monetize {
  ads: Ads;
  otherApps(): Promise<OtherApp[]>;
}

export function createMonetize(group: AgeGroup | null, app: { id: string; appsUrl: string }): Monetize {
  const platform = Capacitor.getPlatform() === 'android' ? 'android' : 'ios';
  // Ô quảng cáo nằm đè lên trang, nên chừa chỗ đúng bằng chiều cao của nó.
  void AdMob.addListener(BANNER_SIZE_EVENT, ({ height }) =>
    document.documentElement.style.setProperty('--ad-height', `${height}px`),
  );
  return {
    ads: createAds(AdMob, group, AD_UNITS[platform]),
    otherApps: () =>
      fetchApps(app.appsUrl, {
        platform,
        self: app.id,
        vietnam: isInVietnam(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.languages),
        language,
      }),
  };
}
