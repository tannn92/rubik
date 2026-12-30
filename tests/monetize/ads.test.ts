import { createAds, type AdSdk } from '../../src/monetize/ads';

const ids = { banner: 'b', interstitial: 'i' };

function fakeSdk(over: Partial<Record<keyof AdSdk, unknown>> = {}) {
  const calls: string[] = [];
  const args: Record<string, unknown> = {};
  const listeners: Record<string, (x?: unknown) => void> = {};
  const does = (name: string, result?: unknown) => async (a?: unknown) => {
    calls.push(name);
    args[name] = a;
    return result;
  };
  const sdk = {
    requestConsentInfo: does('requestConsentInfo', { status: 'REQUIRED', isConsentFormAvailable: true, canRequestAds: false }),
    showConsentForm: does('showConsentForm', { status: 'OBTAINED', canRequestAds: true }),
    showPrivacyOptionsForm: does('showPrivacyOptionsForm'),
    trackingAuthorizationStatus: does('trackingAuthorizationStatus', { status: 'notDetermined' }),
    requestTrackingAuthorization: does('requestTrackingAuthorization'),
    initialize: does('initialize'),
    prepareInterstitial: does('prepareInterstitial'),
    showInterstitial: does('showInterstitial'),
    showBanner: does('showBanner'),
    removeBanner: does('removeBanner'),
    addListener: async (name: string, f: () => void) => {
      listeners[name] = f;
      return { remove: async () => {} };
    },
    ...over,
  } as unknown as AdSdk;
  return { sdk, calls, args, listeners };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

test.each(['child', 'teen', null] as const)('%s: không bao giờ hỏi đồng ý hay theo dõi', async (group) => {
  const f = fakeSdk();
  const ads = createAds(f.sdk, group, ids);
  await ads.start(true);
  await ads.showBanner();
  expect(f.calls).toEqual(['initialize', 'prepareInterstitial', 'showBanner']);
  expect(f.args.prepareInterstitial).toMatchObject({ npa: true });
  expect(f.args.showBanner).toMatchObject({ npa: true });
});

test('người lớn: hỏi đồng ý, rồi hỏi theo dõi, rồi mới bật quảng cáo', async () => {
  const f = fakeSdk();
  await createAds(f.sdk, 'adult', ids).start(true);
  expect(f.calls).toEqual([
    'requestConsentInfo', 'showConsentForm', 'trackingAuthorizationStatus',
    'requestTrackingAuthorization', 'initialize', 'prepareInterstitial',
  ]);
});

test('không được phép hỏi lúc này thì chờ, lần sau mới hỏi', async () => {
  const f = fakeSdk();
  const ads = createAds(f.sdk, 'adult', ids);
  await ads.start(false);
  expect(f.calls).toEqual(['requestConsentInfo']);
  await ads.start(true);
  expect(f.calls).toContain('initialize');
});

test('đã trả lời từ trước thì bật luôn, không hỏi lại; bật một lần duy nhất', async () => {
  const f = fakeSdk({
    requestConsentInfo: async () => ({ status: 'OBTAINED', canRequestAds: true }),
    trackingAuthorizationStatus: async () => ({ status: 'denied' }),
  });
  const ads = createAds(f.sdk, 'adult', ids);
  await ads.start(false);
  await ads.start(true);
  expect(f.calls).toEqual(['initialize', 'prepareInterstitial']);
});

test('từ chối đồng ý: không bật quảng cáo, không hỏi theo dõi', async () => {
  const f = fakeSdk({ showConsentForm: async () => ({ status: 'REQUIRED', canRequestAds: false }) });
  const ads = createAds(f.sdk, 'adult', ids);
  await ads.start(true);
  await ads.showBanner();
  await ads.interstitial();
  expect(f.calls).toEqual(['requestConsentInfo']);
});

test('mất mạng: mọi lệnh đều kết thúc êm', async () => {
  const fail = async () => { throw new Error('offline'); };
  for (const broken of ['requestConsentInfo', 'initialize', 'prepareInterstitial', 'showBanner', 'showInterstitial', 'removeBanner'] as const) {
    const ads = createAds(fakeSdk({ [broken]: fail }).sdk, 'adult', ids);
    await ads.start(true);
    await ads.showBanner();
    await ads.hideBanner();
    if (broken !== 'removeBanner') await ads.interstitial();
  }
});

test('quảng cáo toàn màn hình: chờ tới khi đóng, rồi tải cái kế tiếp', async () => {
  const f = fakeSdk();
  const ads = createAds(f.sdk, 'child', ids);
  await ads.start(true);
  let closed = false;
  const shown = ads.interstitial().then(() => (closed = true));
  await flush();
  f.listeners.interstitialAdShowed();
  await flush();
  expect(closed).toBe(false);
  f.listeners.interstitialAdDismissed();
  await shown;
  await flush();
  expect(f.calls.filter((c) => c === 'prepareInterstitial')).toHaveLength(2);
});

test('hiện lỗi hoặc máy không trả lời: không kẹt', async () => {
  vi.useFakeTimers();
  const f = fakeSdk();
  const ads = createAds(f.sdk, 'child', ids);
  await ads.start(true);
  let done = false;
  void ads.interstitial().then(() => (done = true));
  await vi.advanceTimersByTimeAsync(2900);
  expect(done).toBe(false);
  await vi.advanceTimersByTimeAsync(200);
  expect(done).toBe(true);
  vi.useRealTimers();
});

test('chưa tải xong thì đi tiếp ngay', async () => {
  const f = fakeSdk({ prepareInterstitial: () => new Promise(() => {}) });
  const ads = createAds(f.sdk, 'child', ids);
  void ads.start(true);
  await flush();
  await ads.interstitial();
  expect(f.calls).not.toContain('showInterstitial');
});
