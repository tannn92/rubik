import type {
  AdMobPlugin,
  AdmobConsentInfo,
  BannerAdPluginEvents,
  BannerAdPosition,
  InterstitialAdPluginEvents,
} from '@capacitor-community/admob';
import { adPolicy, type AgeGroup } from './age';

export type AdSdk = Pick<
  AdMobPlugin,
  | 'requestConsentInfo' | 'showConsentForm' | 'showPrivacyOptionsForm'
  | 'trackingAuthorizationStatus' | 'requestTrackingAuthorization' | 'initialize'
  | 'prepareInterstitial' | 'showInterstitial' | 'showBanner' | 'removeBanner' | 'addListener'
>;

export interface Ads {
  /** Bật quảng cáo. `mayAsk` là false khi lúc này không nên hiện bảng hỏi. */
  start(mayAsk: boolean): Promise<void>;
  showBanner(): Promise<void>;
  hideBanner(): Promise<void>;
  /** Xong khi người dùng đóng quảng cáo, hoặc ngay lập tức nếu không có gì để hiện. */
  interstitial(): Promise<void>;
  /** Mở lại bảng lựa chọn quyền riêng tư; null nếu nơi này không cần. */
  privacyChoices(): (() => Promise<void>) | null;
}

const SHOW_TIMEOUT_MS = 3000;

/** Mọi lỗi quảng cáo đều được nuốt: app phải chạy như thường khi không có quảng cáo. */
export function createAds(sdk: AdSdk, group: AgeGroup | null, ids: { banner: string; interstitial: string }): Ads {
  const policy = adPolicy(group);
  let started = false;
  let loaded = false;
  let consent: AdmobConsentInfo | null = null;
  let running: Promise<void> = Promise.resolve();

  const quietly = async (work: () => Promise<unknown>) => {
    try {
      await work();
    } catch {
      // Mất mạng hoặc không có quảng cáo.
    }
  };

  async function allowed(mayAsk: boolean): Promise<boolean> {
    if (!policy.ask) return true;
    consent = await sdk.requestConsentInfo();
    if (consent.status === 'REQUIRED' && consent.isConsentFormAvailable) {
      if (!mayAsk) return false;
      consent = { ...consent, ...(await sdk.showConsentForm()) };
    }
    if (!consent.canRequestAds) return false;
    if ((await sdk.trackingAuthorizationStatus()).status === 'notDetermined') {
      if (!mayAsk) return false;
      await sdk.requestTrackingAuthorization();
    }
    return true;
  }

  async function load(): Promise<void> {
    loaded = false;
    await quietly(async () => {
      await sdk.prepareInterstitial({ adId: ids.interstitial, npa: policy.npa });
      loaded = true;
    });
  }

  return {
    start(mayAsk) {
      running = running.then(() =>
        quietly(async () => {
          if (started || !(await allowed(mayAsk))) return;
          await sdk.initialize(policy.init);
          started = true;
          void load();
        }),
      );
      return running;
    },

    async showBanner() {
      if (!started) return;
      await quietly(() =>
        sdk.showBanner({ adId: ids.banner, npa: policy.npa, position: 'BOTTOM_CENTER' as BannerAdPosition }),
      );
    },

    async hideBanner() {
      if (started) await quietly(() => sdk.removeBanner());
    },

    async interstitial() {
      if (!loaded) return;
      loaded = false;
      await quietly(
        () =>
          new Promise<void>((resolve) => {
            const handles: { remove(): Promise<void> }[] = [];
            const finish = () => {
              clearTimeout(timer);
              handles.forEach((h) => void h.remove());
              resolve();
            };
            const timer = setTimeout(finish, SHOW_TIMEOUT_MS);
            const on = (name: string, f: () => void) =>
              sdk.addListener(name as InterstitialAdPluginEvents.Dismissed, f).then((h) => handles.push(h));
            void Promise.all([
              on('interstitialAdShowed', () => clearTimeout(timer)),
              on('interstitialAdDismissed', finish),
              on('interstitialAdFailedToShow', finish),
            ])
              .then(() => sdk.showInterstitial())
              .catch(finish);
          }),
      );
      void load();
    },

    privacyChoices: () =>
      consent?.privacyOptionsRequirementStatus === 'REQUIRED'
        ? () => quietly(() => sdk.showPrivacyOptionsForm())
        : null,
  };
}

export const BANNER_SIZE_EVENT = 'bannerAdSizeChanged' as BannerAdPluginEvents.SizeChanged;
