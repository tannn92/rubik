import { SOLVED } from '../cube/types';
import { CubeView } from '../guide/cubeView';
import { t } from '../i18n';
import type { Monetize } from '../monetize';
import { button, el } from '../ui';

export function doneScreen(root: HTMLElement, onRestart: () => void, monetize: Monetize | null): () => void {
  let disposed = false;
  const canvas = el('canvas', { class: 'cube', 'aria-hidden': 'true' });
  const more = el('section', { class: 'more-apps', hidden: true });
  const main = el(
    'main',
    { class: 'screen guide' },
    canvas,
    el('div', { class: 'instruction' }, el('h1', {}, t.done)),
    more,
    el('footer', {}, button(t.solveAnother, 'btn primary', () => void leave())),
  );
  root.replaceChildren(main);
  const cube = new CubeView(canvas);
  cube.setState(SOLVED);
  cube.showHolding();

  async function leave(): Promise<void> {
    if (monetize) {
      main.inert = true;
      await monetize.ads.hideBanner();
      await monetize.ads.interstitial();
    }
    if (!disposed) onRestart();
  }

  async function offer(m: Monetize): Promise<void> {
    void m.otherApps().then((apps) => {
      if (disposed || !apps.length) return;
      more.append(
        el('p', { class: 'muted' }, t.moreApps),
        el(
          'div',
          {},
          ...apps.slice(0, 3).map((a) =>
            el('a', { href: a.link, target: '_blank', rel: 'noopener' }, el('img', { src: a.icon, alt: '' }), a.name),
          ),
        ),
      );
      more.hidden = false;
    });
    await m.ads.start(true);
    if (disposed || main.inert) return;
    await m.ads.showBanner();
    // Người dùng có thể đã rời màn hình trong lúc ô quảng cáo đang tải.
    if (disposed || main.inert) await m.ads.hideBanner();
  }
  if (monetize) void offer(monetize);

  return () => {
    disposed = true;
    cube.dispose();
  };
}
